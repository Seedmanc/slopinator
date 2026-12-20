import { Component, OnDestroy, viewChild} from '@angular/core';
import { PhaserGame } from './phaser-game.component';
import { CommonModule } from '@angular/common';
import { EventBus } from '../game/EventBus';
import {FormsModule} from "@angular/forms";
import {Balance} from "../game/const/Balance";
import {RunStatsManager} from "./RunStatsManager";

@Component({
    selector: 'app-root',
    imports: [CommonModule, PhaserGame, FormsModule],
    templateUrl: './app.component.html',
    styleUrl: './app.component.css'
})
export class AppComponent implements OnDestroy {
    batchSize: number;
    loadout = {maxBatch: 4}
    phaserRef = viewChild.required(PhaserGame);
    debug: boolean;
    currentSpread = 0
    requiredSpread = Balance.MinGlobalSpread;

    constructor(public statsMgr: RunStatsManager) {
        EventBus.on('batch:updated', (size) => {
            this.batchSize = size;
        });
        EventBus.on('scene:ready', () => {
           this.debug = this.phaserRef().game.config.physics.arcade.debug
        });
        EventBus.on('spread:changed', (value) => {
           this.currentSpread = value;
        });
        this.loadout.maxBatch = Math.min(this.loadout.maxBatch, Balance.MaxBatchSize)
    }

    changeScene() {// debug only
        const scene = this.phaserRef().scene;
        if (scene) {
            scene['changeScene']();
        }
    }

    onBatchChange() {
        EventBus.emit('batch:change', this.batchSize);
    }
    ngOnDestroy() {
        EventBus.removeAllListeners()
    }
}

export type Loadout = AppComponent['loadout'];
