import Phaser from 'phaser';
import {Registry} from "./main";

declare global { // does nothing as far as I can tell
    namespace Phaser {
        interface Game {
            registry: Registry;
        }

        interface Scene {
            registry: Registry;
        }
    }
}
