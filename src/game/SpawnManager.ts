import {Game} from "./scenes/Game";
import {EventBus} from "./EventBus";
import {AFFINITIES, TAffinity} from "./const/Affinity";
import Enemy from "./models/Enemy";
import Phaser from "phaser";
import Projectile from "./models/Projectile";
import {randomRound} from "./const/core";
import Reaction, {Dislike, Like} from "./models/Reaction";
import {Balance} from "./const/Balance";
import RunDirector from "./RunDirector";

export default class SpawnManager {
    private get director(): RunDirector {
        return this.scene.director;
    }
    constructor(private scene: Game) {}

    spawnWave(first?:boolean) {
        this.scene.time.delayedCall(250, () => this.scene.enemies.clear(true,true))
        this.scene.time.delayedCall(500, () => {
            this.director.runStats.waves++
            EventBus.emit('waves:changed',this.director.runStats.waves)

            AFFINITIES.forEach((_, i: TAffinity) => {
                const enemy = new Enemy(this.scene, this.scene.scale.width / 4 * (i + 1), this.scene.scale.height * 0.25,
                    first ? i : <TAffinity>Phaser.Math.RND.between(0, AFFINITIES.length-1))
                this.scene.enemies.add(enemy);
                if ((!first || this.scene.physics.world.drawDebug) && Phaser.Math.RND.frac()< 0.25 * this.director.runStats.waves)
                    enemy.addShield()
            })
        })
    }

    spawnReactions(failProb: number, src: Enemy, proj: Projectile) {
        const isGood = Phaser.Math.RND.frac() >= failProb;
        const reactCnt = randomRound(isGood, Phaser.Math.RND.frac(), src.alertness, AFFINITIES[src.affinity]['reactivity'], AFFINITIES[proj.affinity]['reactivity'])
        const type = isGood ? Like : Dislike;

        for(let i=0; i<reactCnt; i++) {
            this.scene.time.delayedCall(Balance.ReactDelay * i, () => {
                if (!src?.body)
                    return;
                const reaction = <Reaction>this.scene.groups.get(type).get()
                if (!reaction && this.scene.physics.world.drawDebug)
                    console.warn(type, this.scene.groups.get(type).countActive(), 'not enough');
                reaction?.launch(src.body.center, this.scene.player.body.center, 1 - i%2)
            })
        }
    }

    spawnLikesBurst(src: Enemy, volume) {
        for(let i=0; i<Math.round(Balance.LikesPerBurst*(volume-src.alertness)); i++) {
            const reaction: Like = this.scene.groups.get(Like).get()
            if (!reaction && this.scene.physics.world.drawDebug)
                console.warn(Like, this.scene.groups.get(Like).countActive(), 'not enough');
            reaction?.launch(src, this.scene.player.body.center, 0)
        }
    }
}
