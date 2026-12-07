import Phaser from "phaser";
import {Game} from "../scenes/Game";
import Vector2Like = Phaser.Types.Math.Vector2Like;
import Projectile from "./Projectile";
import Enemy from "./Enemy";

export default class Shield extends Phaser.GameObjects.Container {
    sectors:{start, end}[] = [];
    declare body: Phaser.Physics.Arcade.Body;

    constructor(public scene: Game, size: number, public cnt = 3, public owner: Enemy) {
        super(scene, 0, 0)
        for (let i=0; i<cnt*2; i++) {
            const bias = 20/cnt
            const angle = 360/cnt/2;
            if (i%2) {
                const graphics = scene.add.graphics();
                graphics.lineStyle(10, 0xff0000, 0.75);
                graphics.beginPath();
                const start = i*angle-bias; const end = (i+1)*angle+bias
                graphics.arc(0, 0, size, Phaser.Math.DegToRad(start), Phaser.Math.DegToRad(end));
                graphics.strokePath();
                this.add(graphics)
                this.sectors.push({start, end})
            }
        }
        scene.add.existing(this)
        scene.physics.add.existing(this)
        this.body.setCircle(size,-size,-size);
        scene.tweens.add({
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
            const matrix = this.getWorldTransformMatrix();
            let sx = matrix.getX(1,1); let sy = matrix.getY(1,1);
            const rad = Phaser.Math.Angle.Between(sx, sy, x, y);

            let hitAngleDeg = Phaser.Math.RadToDeg(rad);
            hitAngleDeg = Phaser.Math.Wrap(hitAngleDeg - this.angle, 0, 360);
            return this.sectors.some(({start,end}) => start<end ? hitAngleDeg >= start && hitAngleDeg <= end : hitAngleDeg >= start || hitAngleDeg <= end)

    }
}
