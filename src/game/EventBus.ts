import { Events } from 'phaser';
import EventEmitter = Phaser.Events.EventEmitter;
import {RunSummary} from "../app/RunStatsManager";

interface EvtEmitter extends EventEmitter {
    on<K extends keyof GameEvents>(event: K, fn: (p?: GameEvents[K]) => void, context?: any): this;
    off<K extends keyof GameEvents>(event: K, fn?: (p?: GameEvents[K]) => void, context?: any): this;
    emit<K extends keyof GameEvents>(event: K, p?: GameEvents[K]): boolean;
}

export const EventBus: EvtEmitter = new Events.EventEmitter();

type GameEvents = {
    "site:saturated": number;
    "site:finished": never;
    "score:up": number;
    "batch:change": number; // from angular to game
    "batch:updated": number; //from game to angular
    "scene:ready": Phaser.Scene;
    "player:fire": number;
    "site:hit": number;
    "shield:hit": never;
    "shield:gapshot": never;
    "runstats:get": boolean, // from game to angular
    "runstats:send": RunSummary//from angular to game
};

export class SubBag {
    private offs: Array<() => void> = [];
    on<K extends keyof GameEvents>(emitter: EvtEmitter, event: K|(K[]), fn: ((p: GameEvents[K]) => void), ctx?: any) {
        if (typeof event == 'string')
            event = [event]
        event.forEach(e => {
            emitter.on(e, fn, ctx);
            this.offs.push(() => emitter.off(e, fn, ctx));
        })
    }
    clear() { this.offs.forEach(f => f()); this.offs = []; }
}
