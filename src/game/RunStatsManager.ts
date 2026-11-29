import {EventBus} from "./EventBus";
import Phaser from "phaser";

export type RunSummary = {accuracy: number, score: number, lost?: boolean}

export class RunStatsManager {
    private shotsFired = 0;
    private shotsLanded = 0;
    private score = 0;

    constructor() {
        this.destroy();
        EventBus.on('player:fire', (amt=1)=> {console.log('fire')
            this.shotsFired += amt;
        })
        EventBus.on('enemy:hit', ([enemy, proj])=> {
            this.shotsLanded++;
        })
        EventBus.on('score:up', (base)=> {
            this.score+=base*10;
        })
    }

    get accuracy(): number {
        return Phaser.Math.RoundTo(this.shotsFired && this.shotsLanded/this.shotsFired,-2);
    }

    destroy() {
        EventBus.off('player:fire')
        EventBus.off('enemy:hit')
        EventBus.off('score:up')
    }

    getRunSummary(): RunSummary {
        return {
            accuracy: this.accuracy,
            score: this.score
        }
    }

}
