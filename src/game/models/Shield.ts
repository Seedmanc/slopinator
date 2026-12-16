import Phaser from "phaser";
import {Game} from "../scenes/Game";
import Vector2Like = Phaser.Types.Math.Vector2Like;
import Projectile from "./Projectile";
import Enemy from "./Enemy";
import {makeShieldSectors, Sector, shieldAbsorbs} from "../const/core";
import {EventBus} from "../EventBus";

export default class Shield extends Phaser.GameObjects.Container {
    sectors: Sector[] = [];
    declare body: Phaser.Physics.Arcade.Body;
    readonly thick = 11;

    constructor(public scene: Game, size: number, public cnt = 3, public owner: Enemy) {
        super(scene, 0, 0)
        const graphics = scene.add.graphics();
        this.sectors = makeShieldSectors(cnt)
        this.sectors.forEach(({start, end}) => {
            graphics.lineStyle(this.thick, 0xff0000, 0.75);
            graphics.beginPath();
            graphics.arc(0, 0, size, Phaser.Math.DegToRad(start), Phaser.Math.DegToRad(end));
            graphics.strokePath();
        })
        this.add(graphics)
        scene.add.existing(this)
        scene.physics.add.existing(this)
        this.body.setCircle(size,-size,-size);

        scene.tweens.add({ // the tween is auto-removed on shield destroy
            targets: this,
            angle: Phaser.Math.RND.sign()*360,
            duration: 2500+cnt*1500+Phaser.Math.RND.between(-1500,1500),
            repeat: -1,
            ease: 'Linear'
        });
    }

    hit(proj: Projectile) {
        this.owner.hitShield(proj)
        EventBus.emit('shield:hit')
    }

    absorbs(proj: Vector2Like): boolean {
        if (!this.owner.active)
            return false;
        return shieldAbsorbs(proj, this.getWorldTransformMatrix(), this.angle, this.sectors, this.thick, this.body.radius)
    }
}
