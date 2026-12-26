import Phaser from "phaser";
import K from "../const/ResourceKeys";
import {Game} from "../scenes/Game";
import Projectile from "./Projectile";
import UIPlugin from "phaser4-rex-plugins/templates/ui/ui-plugin";
import LineProgressCanvas = UIPlugin.LineProgressCanvas;
import {AFFINITIES, TAffinity} from "../const/Affinity";
import {EventBus} from "../EventBus";
import {Matchup} from "../const/core";
import Shield from "./Shield";
import {Balance} from "../const/Balance";

export default class Enemy extends Phaser.GameObjects.Container {
    declare body: Phaser.Physics.Arcade.Body;
    shield: Shield;
    alertness: number = 0;
    banned: Phaser.GameObjects.Text;

    private saturation: number = 0;
    private readonly satView: LineProgressCanvas;
    private readonly alertView: LineProgressCanvas;
    private readonly image: Phaser.GameObjects.Image;
    private readonly Texture = K.Website;

    constructor(public scene: Game, x: number, y: number, public affinity: TAffinity) {
        super(scene, x, y)
        this.setDepth(1)
        this.width = scene.textures.get(this.Texture).get().width;
        this.height = scene.textures.get(this.Texture).get().height;

        this.image = scene.add.image(0, 0,  this.Texture)
        this.add(this.image)

        const color = AFFINITIES[affinity].color;
        this.satView = scene.add['rexLineProgressCanvas'](0, 0, 50, 10, color, 0, {
            trackColor: '#000000', trackStrokeColor: color, valuechangeCallback:null //valuechangeCallback is useless but w/o it I get TS2345
        });
        this.alertView = scene.add['rexLineProgressCanvas'](0, 15, 50, 10, 'white', 0, {
            trackColor: '#000000', trackStrokeColor: 'white', valuechangeCallback:null
        });
        this.add(this.satView);
        this.add(this.alertView);

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setCollideWorldBounds(true);
    }

    hit(proj: Projectile): number {
        const matchup = Matchup(this.affinity, proj.affinity, proj.damage)

        this.setAlertness(this.alertness + matchup.alertDelta)
        this.setSaturation(this.saturation + matchup.satDelta)

        if (this.shield)
            EventBus.emit('shield:gapshot', this.shield.sectors.length);

        if (this.saturation >= 1) {
            this.inactivate(true)
        } else if (this.alertness >= 1 && !this.shield)
            this.addShield()

        return matchup.mismatchMul;
    }

    inactivate(good: boolean) {
        this.setActive(false)
        this.body.setEnable(false)
        this.setAlpha(0.5)
        this.shield?.destroy()
        if (!good) {
            this.banned = this.scene.add.text(0,0, '🛇',{color: 'red', fontSize: 1.7*this.width})
            this.banned.setOrigin(0.5,0.4)
            this.add(this.banned)
        }
        EventBus.emit('site:finished', {good, volume: this.saturation, site: this})
    }

    setSaturation(value: number) {
        this.saturation = value;
        this.saturation = Phaser.Math.Clamp(Phaser.Math.RoundTo(this.saturation,-3), 0,1) //rounds to 0.001 to fix javascript float math
        this.satView.setValue(this.saturation)
    }
    setAlertness(value: number) {
        this.alertness = value;
        this.alertness = Phaser.Math.Clamp(Phaser.Math.RoundTo(this.alertness,-3), 0,1)
        this.alertView.setValue(this.alertness)
    }

    hitShield(proj: Projectile) {
        this.setAlertness(this.alertness + proj.damage * 2);
        if (this.alertness >= 1)
            this.inactivate(false) // later captcha will be added before banning
    }

    addShield(sectors: number = Balance.AvgShieldSectors + Phaser.Math.RND.between(-1,1)) {
        this.setAlertness(0)
        this.alertView.trackStrokeColor = 'red';
        this.alertView.barColor = 'red';

        this.shield = new Shield(this.scene, this.height*0.9, sectors, this)
        this.scene.shields.add(this.shield)
        this.add(this.shield)
        this.scene.time.delayedCall(100,() => this.setAlertness(0)) // skip the rest of the proj batch so shield doesn't spawn with extra alertness
    }
}
