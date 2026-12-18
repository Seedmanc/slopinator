import {EventBus, SubBag} from "../game/EventBus";
import Phaser from "phaser";
import {Injectable} from "@angular/core";

export type RunSummary = {accuracy?: number, score: number, lost?: boolean, mastery: number, globalSaturation: number, waves: number} // i really need to get rid of the near-duplicity between summary results and internal "s" object

@Injectable({
    providedIn: 'root',
})
export class RunStatsManager {
    s = {
        shotsFired: 0,
        shotsLanded: 0,
        score: 0,
        mastery: 0,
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
        this.subs.on(EventBus,'score:up', (base)=> {
            this.s.score+=base*10;
        })
    }

    get accuracy(): number {
        return this.s.shotsFired && Math.round(100*this.s.shotsLanded/this.s.shotsFired);
    }

    reset() {
        Object.keys(this.s).forEach(k => {
            if (typeof this.s[k] == 'number')
                this.s[k] = 0
        })
    }
// ts-ignore
    getRunSummary({lost, waves, globalSaturation}: any={}): RunSummary {
        return {
            accuracy: this.accuracy,
            score: this.s.score,
            mastery: this.s.mastery,
            lost,
            waves,
            globalSaturation
        }
    }

}
