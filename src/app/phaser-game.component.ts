import {AfterViewInit, Component, Input, OnDestroy} from "@angular/core";
import Phaser from "phaser";
import StartGame from "../game/main";
import { EventBus } from "../game/EventBus";
import {RunStatsManager} from "./RunStatsManager";
import {Loadout} from "./app.component";

@Component({
    selector: 'phaser-game',
    template: `<div [id]="parentId"></div>`,
    standalone: true,
})
export class PhaserGame implements AfterViewInit,OnDestroy {
    @Input() loadout: Loadout;
    readonly parentId = 'game-container';
    scene: Phaser.Scene;
    game: Phaser.Game;

    constructor(public statsMgr: RunStatsManager) {}

    ngAfterViewInit () {
        this.game = StartGame(this.parentId, this.loadout, this.statsMgr);
        EventBus.on('scene:ready', (scene: Phaser.Scene) => {
            this.scene = scene;
        });
    }

    ngOnDestroy () {
        if (this.game) {
            this.game.destroy(true);
        }
    }
}
