import { Events } from 'phaser';
import EventEmitter = Phaser.Events.EventEmitter;
import {TAffinity} from "./const/Affinity";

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
    "enemy:hit": [enemy:TAffinity, proj:TAffinity];
};

export class SubBag {
    private offs: Array<() => void> = [];
    on<K extends keyof GameEvents>(emitter: EvtEmitter, event: K, fn: Function|any, ctx?: any) {
        emitter.on(event, fn, ctx);
        this.offs.push(() => emitter.off(event, fn, ctx));
    }
    clear() { this.offs.forEach(f => f()); this.offs = []; }
}
