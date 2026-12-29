import {EventBus, SubBag} from '../EventBus';
import Phaser, {Scene} from 'phaser';
import Player from "../models/Player";
import Projectile from "../models/Projectile";
import Enemy from "../models/Enemy";
import {Dislike, Like} from "../models/Reaction";
import Group = Phaser.Physics.Arcade.Group;
import GameObjectWithBody = Phaser.Types.Physics.Arcade.GameObjectWithBody;
import {Balance} from "../const/Balance";
import {Pooled, TPooled} from "../const/core";
import Shield from "../models/Shield";
import {Registry} from "../main";
import {Loadout} from "../../app/app.component";
import SpawnManager from "../SpawnManager";
import RunDirector from "../RunDirector";
import UI from "../UI";

export class Game extends Scene {
    registry: Registry
    player: Player;
    loadout: Loadout;
    groups = new Map<TPooled, Phaser.Physics.Arcade.Group>();
    shields: Group;
    enemies: Group;
    director: RunDirector;
    subs: SubBag;
    private ui: UI;
    private spawner: SpawnManager;

    constructor() {
        super('Game');
    }

    create() {
        this.registry.get('statsMgr').reset();
        this.loadout = this.registry.get('loadout');
        this.time.timeScale = Balance.Speed;
        this.tweens.timeScale = Balance.Speed;
        this.physics.world.timeScale = 1/Balance.Speed  //correct syntax
        this.subs = new SubBag()

        Pooled.forEach(T => this.group(T));
        this.enemies = this.physics.add.group({
            allowGravity:  false,
            classType: Enemy,
            maxSize: 3,
            collideWorldBounds: true
        });
        this.shields = this.physics.add.group({
            allowGravity:  false,
            classType: Shield,
            maxSize: this.enemies.maxSize,
            collideWorldBounds: false
        });
        this.spawner = new SpawnManager(this);
        this.ui = new UI(this)

        this.buildLevel()
        this.addInteractions()
        this.addControls()
        this.addEvents()

        this.director = new RunDirector(this, this.spawner);
        this.director.start()
    }

    update() {
        this.player.stateMachine.update();
        this.player.update()
    }

    private group(type:TPooled) {
        const group = this.physics.add.group({
            allowGravity:  true,
            classType: type,
            maxSize: Balance.ProjPoolSize,
            collideWorldBounds: true
        });
        this.groups.set(type, group);
    }

    private buildLevel() {
        this.player = new Player(this, this.scale.width / 2, this.scale.height * 0.75);

        const enemyZone = this.add.zone(0, 0, this.scale.width, this.scale.height / 2).setOrigin(0, 0);
        this.physics.add.existing(enemyZone, true);
        this.physics.add.collider(this.player, enemyZone, null,() => !this.physics.world.drawDebug);

        const playerZone = this.add.zone(0, this.scale.height / 2, this.scale.width, this.scale.height / 2).setOrigin(0, 0);
        this.physics.add.existing(playerZone, true);
        this.physics.add.collider(this.enemies, playerZone);

        this.spawner.spawnWave(true)
    }
    private addInteractions() {
        this.physics.add.collider(this.player, this.groups.get(Dislike), (plr:Player, reaction:Dislike) => {
            plr.disliked(reaction)
            reaction.disableBody();
        });
        this.physics.add.overlap(this.player, this.groups.get(Like), (plr:Player, reaction:Like) => {
            reaction.disableBody();
            plr.liked(reaction)
        });
        this.physics.add.overlap(this.player.grazer, this.groups.get(Dislike), (grz: GameObjectWithBody , proj: Dislike) => {
            proj.grazed = this.time.delayedCall(2000*(grz.body.height-this.player.body.height)/proj.body.speed, ()=> EventBus.emit('player:grazed', proj));
        }, (grz, proj: Dislike) => !proj.grazed && (this.player.isMoving || this.physics.world.drawDebug)); // should I stick this logic into Player?

        this.physics.world.on('worldbounds', (body) => {
            if (Pooled.some(type => body.gameObject instanceof type))
                body.gameObject.disableBody(true, true);
        });

        this.physics.add.overlap(this.shields, this.groups.get(Projectile), (shield:Shield, proj:Projectile) => {
            shield.hit(proj)
            proj.disableBody(true, true);
        }, (s: Shield, p: Projectile) => s.absorbs(p))

        this.physics.add.overlap(this.enemies, this.groups.get(Projectile), (enemy:Enemy, proj:Projectile) => {
            const mismatchMul = enemy.hit(proj)
            this.spawner.spawnReactions(mismatchMul, enemy, proj)
            EventBus.emit('site:hit', mismatchMul);
            proj.disableBody(true, true);
        }, (e: Enemy) => e.active)
    }
    private addControls() {
        this.input.keyboard.on('keydown-Q',()=>this.player.updateBatch(this.player.batchSize-1));
        this.input.keyboard.on('keydown-E',()=>this.player.updateBatch(this.player.batchSize+1));
        this.input.on('wheel', (_, __, ___, deltaY:number) =>  this.player.updateBatch(this.player.batchSize-Math.sign(deltaY)));
        if (this.game.config.physics.arcade.debug)
            this.input.keyboard.on('keydown-P', (event) => {
                if (event.shiftKey) {
                    event.preventDefault();
                    this.physics.world.drawDebug = !this.physics.world.drawDebug;
                }
            });
    }
    private addEvents() {
        this.subs.on(EventBus,'batch:change', this.player.updateBatch, this.player);
        this.subs.on(EventBus,'player:dead', () => this.changeScene('GameOver', true))
        this.time.addEvent({
            delay: 1000,
            loop: true,
            callback: () => EventBus.emit('time:seconds')
        });

        EventBus.emit('scene:ready', this);

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.subs.clear()
        });
    }

    changeScene(which = 'GameOver', lost: boolean) {
        const results = this.registry.get('statsMgr').getRunSummary(lost)
        this.scene.start(which, results)
    }
}
