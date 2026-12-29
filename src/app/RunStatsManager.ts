import {EventBus, SubBag} from "../game/EventBus";
import {Injectable} from "@angular/core";
import {Balance} from "../game/const/Balance";

export type RunSummary = ReturnType<RunStatsManager['getRunSummary']>

@Injectable({
    providedIn: 'root',
})
export class RunStatsManager {
    s = {
        shotsFired: 0,
        shotsLanded: 0,
        donations: 0,
        mastery: 0,
        seconds: 0,
        spread: 0,
        waves: 0,
        bills: 0
    }
    private subs: SubBag;

    constructor() {
        this.subs = new SubBag() // not even sure I need them cleared if this is a singleton
        this.subs.on(EventBus,'player:fire', (amt=1)=> {
            this.s.shotsFired += amt;
            this.s.bills+=Math.sqrt(amt/2)
        })
        this.subs.on(EventBus,['site:hit', 'shield:hit'], ()=> {
            this.s.shotsLanded++;
        })
        this.subs.on(EventBus,['site:hit'], (mismatch)=> {
            if (mismatch === 0)
                this.s.mastery++;
        })
        this.subs.on(EventBus,['shield:gapshot'], (sectors)=> {
            this.s.mastery+= 0.2*(sectors-Balance.AvgShieldSectors+2);
        })
        this.subs.on(EventBus,'score:up', ()=> {
            this.s.donations++;
        })
        this.subs.on(EventBus,'time:seconds', ()=> {
            this.s.seconds++;
        })
        this.subs.on(EventBus,'spread:changed', (value) => {
            this.s.spread = value;
        });
        this.subs.on(EventBus,'waves:changed', (value) => {
            this.s.waves = value;
        });
        this.subs.on(EventBus,'player:grazed', () => {
            this.s.mastery+= 0.5;
        });
    }

    get accuracy(): number {
        return this.s.shotsFired && Math.round(100*this.s.shotsLanded/this.s.shotsFired);
    }
    get earnings(): number {
        return Math.max(0, Math.round(this.s.donations - this.s.bills));
    }

    reset() {
        Object.keys(this.s).forEach(k => {
            if (typeof this.s[k] == 'number')
                this.s[k] = 0
        })
    }

    getRunSummary(lost?: boolean) {
        return {
            accuracy: this.accuracy,
            donations: this.s.donations,
            bills: Math.round(this.s.bills),
            mastery: Math.round(this.s.mastery),
            lost,
            waves: this.s.waves,
            spread: this.s.spread,
            earnings: this.earnings
        }
    }
}
