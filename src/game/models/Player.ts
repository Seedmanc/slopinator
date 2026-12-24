import Phaser from "phaser";
import K from "../const/ResourceKeys";
import EightDirection from "phaser4-rex-plugins/plugins/behaviors/eightdirection/EightDirection";
import {EventBus} from "../EventBus";
import { Game } from "../scenes/Game";
import StateMachine from "../states/StateMachine";
import IdleState from "../states/Idle";
import SwitchingState from "../states/Switching";
import EightDirectionPlugin from "phaser4-rex-plugins/plugins/eightdirection-plugin";
import UIPlugin from "phaser4-rex-plugins/templates/ui/ui-plugin";
import CircularProgressCanvas = UIPlugin.CircularProgressCanvas;
import Projectile from "./Projectile";
import {AFFINITIES, Affinity, TAffinity} from "../const/Affinity";
import LineProgressCanvas = UIPlugin.LineProgressCanvas;
import {Dislike, Like} from "./Reaction";
import {Balance} from "../const/Balance";
import RoundTo = Phaser.Math.RoundTo;
import Clamp = Phaser.Math.Clamp;
import Vector2Like = Phaser.Types.Math.Vector2Like;
import Zone = Phaser.GameObjects.Zone;

export default class Player extends Phaser.GameObjects.Container {
    batchSize = 1;
    declare body: Phaser.Physics.Arcade.Body;
    stateMachine: StateMachine<Player>
    hp = 1;

    #barrel: Phaser.GameObjects.Image;
    #sprite: Phaser.GameObjects.Image;
    #batchPreview: Phaser.GameObjects.Container;
    #hpView: LineProgressCanvas;
    grazer: Zone;
    readonly #cursorKeys;
    _eightDirection: EightDirection;
    _fireDelayMs = 1000/Balance.FireRate;
    _defaultSpeed = 400;
    _ammoIndex: TAffinity = Affinity.Realism;
    _cooldown: CircularProgressCanvas;
    _nextFireAt=0;
    get _ammo(): { type: string, color: string } {
        return AFFINITIES[this._ammoIndex];
    }
    get isMoving(): boolean {
        return Object.values(this.#cursorKeys).some(key => key['isDown'])
    }

    constructor(public scene: Game, x: number, y: number) {
        super(scene, x, y)
        this.width = scene.textures.get(K.Player).get().width;
        this.height = scene.textures.get(K.Player).get().height;

        this.addParts(scene)
        this.body.setCollideWorldBounds(true);
        scene.input.on('pointermove', this.updateAim, this);
        this.#cursorKeys = scene.input.keyboard.addKeys({
            up: 'W', down: 'S', left: 'A', right: 'D'
        });
        this._eightDirection = (<EightDirectionPlugin>scene.plugins.get('rexEightDirection'))
            .add(this, { cursorKeys: this.#cursorKeys, speed: this._defaultSpeed});

        this.addStates();
    }

    update() {
        if (this.isMoving)
            this.updateAim(this.scene.input.activePointer)
    }

    updateBatch(size = this.batchSize) {
        this.batchSize = Phaser.Math.Clamp(size,1, this.scene.loadout.maxBatch);
        this.#batchPreview.removeAll(true);

        const rectangles = [] ;
        for (let i = 0; i < this.batchSize; i++) {
            let rect = this.scene.add.rectangle(0, 0, 10, 10, Phaser.Display.Color.ValueToColor(this._ammo.color).color,0.7);
            rectangles.push(rect);
            this.#batchPreview.add(rect);
        }
        const blkSize = rectangles[0].width;
        const w = this.batchSize - Math.floor(this.batchSize / 4) * 2 //1 2 3 4 => 1 2 3 2, matching WebUI's batch image layout
        Phaser.Actions.GridAlign(rectangles, {
            width: w, height: 2,
            cellWidth: 2*blkSize, cellHeight: 2*blkSize,
            x: -5-blkSize*(w-1), y: -45
        });

        EventBus.emit('batch:updated', this.batchSize);
    }

    fireBullets() {
        this.#batchPreview.each(el => {
            const bullet: Projectile = this.scene.groups.get(Projectile).get()
            bullet.setAffinity(this._ammoIndex);
            const matrix = el.getWorldTransformMatrix();
            let x = matrix.tx; let y = matrix.ty;
            bullet.enableBody(true, x, y, true, true);
            this.scene.physics.velocityFromAngle(this.#barrel.angle, bullet.speed, bullet.body.velocity);
            bullet.setAngle(0);
        })
        EventBus.emit('player:fire', this.batchSize);
    }

    _setAmmo(pendingAmmo: TAffinity) {
        this._ammoIndex = pendingAmmo;
        this.updateBatch()
    }

    disliked(reaction: Dislike) {
        this.hp -= reaction.BaseDmg;
        this.hp = Clamp(RoundTo(this.hp, -3), 0, 1)
        this.#hpView.setValue(this.hp);
        EventBus.emit('player:hit')
        this.body.acceleration.copy(reaction.body.velocity).scale(Balance.DmgKickback)
        this.scene.time.delayedCall(Balance.DmgKickback*10,() =>{
            this.body.setAcceleration(0)
            if (this.hp<=0) {
                this.scene.changeScene('GameOver', true)
            }
        })
    }

    liked(reaction:Like) {
        if (this.hp<1) {
            this.hp += reaction.BaseDmg;
            this.hp = Clamp(RoundTo(this.hp, -3), 0, 1)
            this.#hpView.setValue(this.hp);
        } else
            EventBus.emit('score:up', reaction.BaseDmg)
    }

    private addParts(scene: Game) {
        this.#barrel = scene.add.image(0, 0,  K.Barrel).setOrigin(0, 0.5).setAngle(-90);
        this.#sprite = scene.add.image(0, 0,  K.Player)
        this.add(this.#sprite)
        this.add(this.#barrel)

        this.#batchPreview = scene.add.container(0, 0);
        this.add(this.#batchPreview);
        this.updateBatch()

        this.#hpView = scene.add['rexLineProgressCanvas'](0, 20, this.width, 9, 'blue', this.hp, {
            trackColor: '#000000', trackStrokeColor: 'cyan', valuechangeCallback:null //valuechangeCallback is useless but w/o it I get TS2345
        });
        this.add(this.#hpView)

        this._cooldown = this.scene.add['rexCircularProgressCanvas']({
            x: 0, y: 0,
            radius: scene.textures.get(K.Player).get().width,
            anticlockwise: true, startAngle: 0,
            valuechangeCallback:null // useless but otherwise TS2769: No overload matches this call.
        })
        this.add(this._cooldown);

        this.grazer = new Zone(this.scene,0,-Balance.ProjSize-2,this.width+Balance.ProjSize*4+4, this.height+Balance.ProjSize)
        scene.physics.add.existing(this.grazer);
        this.add(this.grazer)

        scene.add.existing(this);
        scene.physics.add.existing(this);
    }

    private updateAim(ptr:Vector2Like) {
        let targetAngle = Phaser.Math.RadToDeg(Phaser.Math.Angle.Between(this.x, this.y, ptr.x, ptr.y));
        if (targetAngle > 0 && !this.scene.physics.world.drawDebug) {
            targetAngle = targetAngle > 90 ? -180 : 0;
        }
        this.#barrel.setAngle(targetAngle);
        this.#batchPreview.setAngle(this.#barrel.angle+90)
    }

    private addStates() {
        this.stateMachine = new StateMachine<Player>(this, 'player')
        this.stateMachine
            .addState('S.Idle', IdleState)
            .addState('S.Switching', SwitchingState)
            .setState('S.Idle');
    }
}
