import Phaser from "phaser";
import {Game} from "../scenes/Game";
import Vector2Like = Phaser.Types.Math.Vector2Like;
import Projectile from "./Projectile";
import Enemy from "./Enemy";

export default class Shield extends Phaser.GameObjects.Container {
    sectors:{start, end}[] = [];
    declare body: Phaser.Physics.Arcade.Body;
    readonly thick = 10;

    constructor(public scene: Game, size: number, public cnt = 3, public owner: Enemy) {
        super(scene, 0, 0)
        for (let i=0; i<cnt*2; i++) {
            const bias = 10/cnt
            const angle = 360/cnt/2;
            if (i%2) {
                const graphics = scene.add.graphics();
                graphics.lineStyle(this.thick, 0xff0000, 0.75);
                graphics.beginPath();
                const start = i*angle-bias; const end = Math.min(360,(i+1)*angle+bias)
                graphics.arc(0, 0, size, Phaser.Math.DegToRad(start), Phaser.Math.DegToRad(end));
                graphics.strokePath();
                this.add(graphics)
                this.sectors.push({start, end})
            }
        }
        scene.add.existing(this)
        scene.physics.add.existing(this)
        this.body.setCircle(size,-size,-size);
        scene.tweens.add({ // the tween is auto-removed on shield destroy
            targets: this,
            angle: Phaser.Math.RND.sign()*360,
            duration: 5000+Phaser.Math.RND.between(-2000,2000),
            repeat: -1,
            ease: 'Linear'
        });
    }

    hit(proj: Projectile) {
        this.owner.hitShield(proj)
    }

    absorbs({x,y}:Vector2Like): boolean {
        if (!this.owner.active)
            return false;
        const matrix = this.getWorldTransformMatrix();
        let sx = matrix.tx; let sy = matrix.ty;
        const rad = Phaser.Math.Angle.Between(sx, sy, x, y);
        //const angularRadius =  Phaser.Math.RadToDeg(2*Math.atan(projRadius / this.body.radius)); TODO account for proj size

        let hitAngleDeg = Phaser.Math.RadToDeg(rad);
        hitAngleDeg = Phaser.Math.Wrap(hitAngleDeg - this.angle, 0, 360 );
        const dist = Phaser.Math.Distance.Between(x,y,sx,sy)
        return dist >= this.body.radius-this.thick && this.sectors.some(({start,end}) => hitAngleDeg >= start && hitAngleDeg < end)
    }
}
