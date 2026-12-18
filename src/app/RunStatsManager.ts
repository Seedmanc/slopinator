import {EventBus, SubBag} from "../game/EventBus";
import Phaser from "phaser";
import {Injectable} from "@angular/core";

export type RunSummary = {accuracy?: number, score: number, lost?: boolean, mastery: number, saturation: number, waves: number} // i really need to get rid of the near-duplicity between summary results and internal "s" object

@Injectable({
    providedIn: 'root',
})
export class RunStatsManager {
    s = {
        shotsFired: 0,
        shotsLanded: 0,
        score: 0,
        saturation: 0,
        mastery: 0,
        waves: 0
    }
    private subs: SubBag;

    constructor() {
        this.subs = new SubBag() // not even sure I need them cleared if this is a singleton
        this.subs.on(EventBus,'player:fire', (amt=1)=> {
            this.s.shotsFired += amt;
        })
        this.subs.on(EventBus,['site:hit', 'shield:hit'], ()=> {
            this.s.shotsLanded++;
        })
        this.subs.on(EventBus,['site:hit'], (mismatch)=> {
            if (mismatch === 0)
                this.s.mastery++;
        })
        this.subs.on(EventBus,['shield:gapshot'], ()=> {
            this.s.mastery+= 0.5;
        })
        this.subs.on(EventBus,['site:saturated'], (capacity)=> {
            this.s.saturation+= capacity;
        })
        this.subs.on(EventBus,'score:up', (base)=> {
            this.s.score+=base*10;
        })
        this.subs.on(EventBus,'waves:new', ()=> {
            this.s.waves++;
        })
    }

    get accuracy(): number {
        return Phaser.Math.RoundTo(this.s.shotsFired && this.s.shotsLanded/this.s.shotsFired,-2); //even with round here I still get 57.999 on gameover screen
    }

    reset() {
        Object.keys(this.s).forEach(k => {
            if (typeof this.s[k] == 'number')
                this.s[k] = 0
        })
    }

    getRunSummary(lost?: boolean): RunSummary {
        return {
            accuracy: this.accuracy,
            score: this.s.score,
            mastery: this.s.mastery,
            saturation: this.s.saturation,
            lost,
            waves: this.s.waves
        }
    }

}
