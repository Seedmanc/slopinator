import Phaser from "phaser";
import {Game} from "../scenes/Game";
import Vector2Like = Phaser.Types.Math.Vector2Like;
import {Balance} from "../const/Balance";
import {getAirToGroundAngle} from "../const/core";

export default abstract class Reaction extends Phaser.GameObjects.Text {
     declare body: Phaser.Physics.Arcade.Body;
     private static readonly dislike = ['💢', '😡', '🚫', '👎','🤢'];
     private static readonly like = ['❤','👍','👌','🎯','💋'];
     protected abstract readonly bgColor: string;
     protected abstract speed;
     readonly BaseDmg = Balance.Damage;

     protected constructor(public scene: Game, x: number, y: number, type: 'like'|'dislike') {
         super(scene, x, y, Phaser.Math.RND.pick(Reaction[type]) , {})
         scene.add.existing(this);
         scene.physics.add.existing(this);

         this.body.setCircle(Balance.ProjSize)
         this.setScale(1.5 ,1.5)
         this.setOrigin(0.25,0.5);
         this.body.setCollideWorldBounds(true, null, null, true)
     }
     disableBody() {
         this.setActive(false);
         this.setVisible(false);
         this.body.enable=false;
     }
     abstract launch(src: Vector2Like, ...args)

     protected enableBody({x, y}: Vector2Like) {
        this.body.reset(x, y);
        this.body.setEnable(true)
        this.setActive(true);
        this.setVisible(true);
        this.setShadow(0, 0, this.bgColor, 10, false, true);
     }
}


export class Like extends Reaction {
    protected readonly bgColor = 'lime'
    protected speed = 350;
    constructor(scene:Game, x: number, y: number) {
        super(scene, x, y, 'like')
        this.body.setCircle(this.body.radius+1)
        this.body.setOffset(2,-1)
    }
    launch(src: Vector2Like, {x, y}: Vector2Like, targeted: number) {
        const direction = targeted ? 90 : Phaser.Math.RadToDeg(Phaser.Math.Angle.Between(src.x,src.y, x,y));
        const spread = targeted ? 60 : 45;
        this.enableBody(src)
        this.scene.physics.velocityFromAngle(Phaser.Math.Clamp(Phaser.Math.RND.between(direction-spread, direction+spread), 15,180-15),
            this.speed, this.body.velocity)
    }
}


export class Dislike extends Reaction {
    private readonly gravity = 1000;
    protected readonly bgColor = 'magenta'
    protected speed = 350;
    grazed?: Phaser.Time.TimerEvent;

    constructor(scene:Game, x: number, y: number) {
        super(scene, x, y, 'dislike')
        this.body.setCircle(this.body.radius-1)
        this.body.setOffset(4,0)
    }

    disableBody() {
        super.disableBody();
        this.grazed?.remove(false)
        this.grazed = null;
    }

    launch(src: Vector2Like, {x, y}: Vector2Like, high = 0) {
        this.enableBody(src)
        this.body.setGravityY(this.gravity)
        const {angles,speed}  = getAirToGroundAngle(src, x,y, this.speed, this.body.gravity.y, this.scene.player.body.halfWidth)
        this.scene.physics.velocityFromAngle(Phaser.Math.RadToDeg(angles[high]), speed, this.body.velocity);
    }
}
