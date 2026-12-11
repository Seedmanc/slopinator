import {EventBus, SubBag} from "./EventBus";
import Phaser from "phaser";

export type RunSummary = {accuracy: number, score: number, lost?: boolean}

export class RunStatsManager {
    private shotsFired = 0;
    private shotsLanded = 0;
    private score = 0;
    private subs: SubBag;

    constructor() {
        this.subs = new SubBag()
        this.subs.on(EventBus,'player:fire', (amt=1)=> {
            this.shotsFired += amt;
        })
        this.subs.on(EventBus,['enemy:hit', 'shield:hit'], ()=> {
            this.shotsLanded++;
        })
        this.subs.on(EventBus,'score:up', (base)=> {
            this.score+=base*10;
        })
    }

    get accuracy(): number {
        return Phaser.Math.RoundTo(this.shotsFired && this.shotsLanded/this.shotsFired,-2);
    }

    destroy() {
        this.subs.clear()
    }

    getRunSummary(): RunSummary {
        return {
            accuracy: this.accuracy,
            score: this.score
        }
    }

}
