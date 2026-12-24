import { Boot } from './scenes/Boot';
import { GameOver } from './scenes/GameOver';
import { Game as MainGame } from './scenes/Game';
import { MainMenu } from './scenes/MainMenu';
import { AUTO, Game } from 'phaser';
import { Preloader } from './scenes/Preloader';
import CircularProgressCanvasPlugin from 'phaser4-rex-plugins/plugins/circularprogresscanvas-plugin.js';
import EightDirectionPlugin from "phaser4-rex-plugins/plugins/eightdirection-plugin";
import LineProgressCanvasPlugin from 'phaser4-rex-plugins/plugins/lineprogresscanvas-plugin.js';
import {RunStatsManager} from "../app/RunStatsManager";
import {Loadout} from "../app/app.component";
import UIPlugin from "phaser4-rex-plugins/templates/ui/ui-plugin";


// Find out more information about the Game Config at:
// https://docs.phaser.io/api-documentation/typedef/types-core#gameconfig
export const Config: Phaser.Types.Core.GameConfig = {
    type: AUTO,
    width: 1000,
    height: 1000,
    fps: {
        target: 60
    },
    disableContextMenu: true,
    backgroundColor: '#028af880',
    //transparent: true,
    scene: [
       // Boot,
        Preloader,
        MainMenu,
        MainGame,
        GameOver
    ],
    physics: {
        default: 'arcade',
        arcade: {
              debug: true
        }
    },
    input: {
        windowEvents: false
    },
    plugins: {
        scene: [{
            key: 'rexUI',
            plugin: UIPlugin,
            mapping: 'rexUI'
        }],
        global: [{
            key: 'rexCircularProgressCanvas',
            plugin: CircularProgressCanvasPlugin,
            start: true
        },{
            key: 'rexEightDirection',
            plugin: EightDirectionPlugin,
            start: true
        },{
            key: 'rexLineProgressCanvas',
            plugin: LineProgressCanvasPlugin,
            start: true
        }]
    },
};

type RegistryEntries = {
    loadout: Loadout;
    statsMgr: RunStatsManager
}

export interface Registry extends Phaser.Data.DataManager {
    set<K extends keyof RegistryEntries>(key: K, data: RegistryEntries[K]): this;
    set(data: Partial<RegistryEntries>): this;
    get<K extends keyof RegistryEntries>(key: K): RegistryEntries[K] | undefined;
}

const StartGame = (parent: string, loadout: Loadout, statsMgr: RunStatsManager) => {
    const game = new Game({ ...Config, parent});
    game.registry.set('loadout', loadout)   //not sure how to apply the above typing here, not just in scenes
    game.registry.set('statsMgr', statsMgr) // feels weird sticking an entire manager into registry
    return game;
}

export default StartGame;
