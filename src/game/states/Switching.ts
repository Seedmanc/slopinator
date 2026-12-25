import {IState} from "./StateMachine";
import Player from "../models/Player";
import {AFFINITIES, TAffinity} from "../const/Affinity";
import {Balance} from "../const/Balance";

export default abstract class SwitchingState implements IState<Player> {
    static onUpdate(this: Player) {}
    static onEnter(plr: Player, nextAmmo: TAffinity) {
        const hdd = plr.scene.registry.get('loadout').hdd;
        plr._cooldown.setVisible(true)
        plr._cooldown.setTrackColor(plr._ammo.color)
        plr._cooldown.setBarColor(AFFINITIES[nextAmmo]?.color)
        plr._cooldown.setValue(0);
        plr.scene.tweens.killTweensOf(plr._cooldown)
        plr.scene.tweens.add({
            targets: plr._cooldown,
            value: 1,
            duration: Balance.AmmoSwitchDelay*(hdd ? 1.5 : 1),
            ease: (v) => {
                return hdd ? v + (Math.random() - 0.5) * 0.1 : v;
            },
            onUpdate: () => {
                if (hdd)
                    plr._eightDirection.setSpeed(Math.random()*plr._defaultSpeed)
            },
            onComplete: () => {
                plr._setAmmo(nextAmmo)
                plr.stateMachine.setState('S.Idle')
            }
        })
    }
    static onExit(this: Player) {
        this._cooldown.setVisible(false)
    }

}
