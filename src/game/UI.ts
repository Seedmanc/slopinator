import {Game} from "./scenes/Game";
import Vector2Like = Phaser.Types.Math.Vector2Like;
import {EventBus} from "./EventBus";

export default class UI {
    messages = {
        graze: {msg:'Grazed!',  cfg: { fontSize: '16px', color: 'white' , fontStyle:'bold'}},
        money: {msg:'$',        cfg: { fontSize: '24px', color: 'lime', fontStyle:'bold' }}
    }
    constructor(public scene: Game) {
        scene.subs.on(EventBus, 'score:up', (vec2) => this.showAt('money', vec2 ))
        scene.subs.on(EventBus, 'player:grazed', (vec2) => this.showAt('graze', vec2 ))
    }

    showAt(what: keyof  UI['messages'], {x, y}: Vector2Like) {
        const txt = this.scene.add.text(x, y, this.messages[what].msg, this.messages[what].cfg)
            .setOrigin(0.5)
            .setDepth(2);

        this.scene.tweens.add({
            targets: txt,
            y:y-20,
            alpha: 0,
            duration: 1500,
            ease: 'Cubic.easeOut',
            onComplete: () => txt.destroy()
        });
    }
}
