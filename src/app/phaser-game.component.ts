import {AfterViewInit, Component, Input} from "@angular/core";
import Phaser from "phaser";
import StartGame from "../game/main";
import { EventBus } from "../game/EventBus";
import {RunStatsManager} from "./RunStatsManager";

@Component({
    selector: 'phaser-game',
    template: `<div [id]="parentId"></div>`,
    standalone: true,
})
export class PhaserGame implements AfterViewInit {
    @Input() loadout;
    readonly parentId = 'game-container';
    scene: Phaser.Scene;
    game: Phaser.Game;
    sceneCallback: (scene: Phaser.Scene) => void;

    constructor(public statsMgr: RunStatsManager) {}

    ngAfterViewInit () {
        this.game = StartGame(this.parentId, this.loadout, this.statsMgr);
        EventBus.on('scene:ready', (scene: Phaser.Scene) => {
            this.scene = scene;
            if (this.sceneCallback) {
                this.sceneCallback(scene);
            }
        });
    }

    ngOnDestroy () {
        if (this.game) {
            this.game.destroy(true);
        }
    }
}
