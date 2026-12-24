import {IState} from "./StateMachine";
import Player from "../models/Player";
import {AFFINITIES} from "../const/Affinity";
import Projectile from "../models/Projectile";

export default abstract class IdleState implements IState<Player> {
    static onUpdate(this: Player) {
        if (this.scene.input.activePointer.leftButtonDown() &&
            this.scene.time.now >= this._nextFireAt) {
            if (this.scene.groups.get(Projectile)?.getTotalFree() >= this.batchSize) {
                this.fireBullets();
                this._nextFireAt = this.scene.time.now + this._fireDelayMs*Math.sqrt(this.batchSize);
            } else if (this.scene.physics.world.drawDebug)
                console.warn(Projectile, this.scene.groups.get(Projectile).countActive(), 'not enough')
        }
    }
    static onEnter(plr: Player) {
        plr._eightDirection.setSpeed(plr._defaultSpeed)
        plr._cooldown.setVisible(false);
        plr.scene.input.keyboard.on('keydown', e => { //can't store callback in method as it needs plr
            let index = parseInt(e.key)-1;
            if (!isNaN(index) && 0<= index && index <= (AFFINITIES.length-1) && index != plr._ammoIndex)
                plr.stateMachine.setState('S.Switching', index )
        });
    }

    static onExit(this: Player) {
        this.scene.input.keyboard.off('keydown') //the P debug toggle bound to keydown still works
    }

}
