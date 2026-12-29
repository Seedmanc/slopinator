import {Game} from "./scenes/Game";
import SpawnManager from "./SpawnManager";
import {EventBus, SubBag} from "./EventBus";
import {Balance} from "./const/Balance";

export default class RunDirector {
    private subs: SubBag;
    runStats: {waves: number, spread: number};

    constructor(private scene: Game, private spawner: SpawnManager) {this.subs = scene.subs;}

    start() {
        this.runStats = {
            waves: 0,
            spread: 0
        }
        this.subs.on(EventBus,'site:finished', ({good, volume, site}) => { // TODO consider whether we can predict the last wave won't be enough to meet spread reqs and gameover sooner
            if (good) {
                this.setGlobalSpread(this.runStats.spread + volume);
                if (!(this.scene.enemies.countActive()==0 && this.runStats.waves >= Balance.MaxWaves)) //no time to catch last burst when run's ending
                    this.spawner.spawnLikesBurst(site, volume)
            }

            if (this.scene.enemies.countActive() == 0) {
                if (this.runStats.waves >= Balance.MaxWaves || this.runStats.spread >= Balance.MinGlobalSpread) {
                    this.scene.scene.pause()
                    window.setTimeout(() => { //can't use scene.time because it's paused
                        this.scene.scene.stop()
                        this.scene.changeScene('GameOver', this.runStats.spread < Balance.MinGlobalSpread)
                    }, 1000 / Balance.Speed)
                } else
                    this.spawner.spawnWave()
            }
        });
    }

    private setGlobalSpread(value: number) {
        this.runStats.spread = value;
        EventBus.emit('spread:changed', value);
    }
}
