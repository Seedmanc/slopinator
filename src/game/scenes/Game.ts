import {EventBus, SubBag} from '../EventBus';
import Phaser, {Scene} from 'phaser';
import Player from "../models/Player";
import Projectile from "../models/Projectile";
import Enemy from "../models/Enemy";
import Reaction, {Dislike, Like} from "../models/Reaction";
import {AFFINITIES, TAffinity} from "../const/Affinity";
import Group = Phaser.Physics.Arcade.Group;
import GameObjectWithBody = Phaser.Types.Physics.Arcade.GameObjectWithBody;
import {Balance} from "../const/Balance";
import {Pooled, randomRound, TPooled} from "../const/core";
import Shield from "../models/Shield";
import {Registry} from "../main";
import {Loadout} from "../../app/app.component";
import Toast from "phaser4-rex-plugins/templates/ui/toast/Toast";

export class Game extends Scene {
    registry: Registry
    player: Player;
    loadout: Loadout;
    groups = new Map<TPooled, Phaser.Physics.Arcade.Group>();
    shields: Group;
    runStats: {waves: number, spread: number};
    private enemies: Group;
    private subs: SubBag;
    toast: Toast

    constructor() {
        super('Game');
    }

    create() {
        this.registry.get('statsMgr').reset();
        this.loadout = this.registry.get('loadout');
        this.time.timeScale = Balance.Speed;
        this.tweens.timeScale = Balance.Speed;
        this.physics.world.timeScale = 1/Balance.Speed  //correct syntax
        this.subs = new SubBag()

        this.runStats = {
            waves: 0,
            spread: 0
        }

        Pooled.forEach(T => this.group(T));
        this.enemies = this.physics.add.group({
            allowGravity:  false,
            classType: Enemy,
            maxSize: 3,
            collideWorldBounds: true
        });
        this.shields = this.physics.add.group({
            allowGravity:  false,
            classType: Shield,
            maxSize: this.enemies.maxSize,
            collideWorldBounds: false
        });
        this.toast = this['rexUI'].add.toast({
            text: this.add.text(0, 0, '', { fontSize: '16px', color: '#ffffff' }),
            duration: {
                in: 0,
                hold: 400,
                out: 100
            }
        });

        this.buildLevel()
        this.addInteractions()
        this.addControls()
        this.addEvents()

        this.setGlobalSat(0)
    }

    update() {
        this.player.stateMachine.update();
        this.player.update()
    }

    private group<T extends GameObjectWithBody>(type:TPooled) {
        const group = this.physics.add.group({
            allowGravity:  true,
            classType: type,
            maxSize: Balance.ProjPoolSize,
            collideWorldBounds: true
        });
        this.groups.set(type, group);
    }

    private buildLevel() {
        this.player = new Player(this, this.scale.width / 2, this.scale.height * 0.75);

        const playerZone = this.add.zone(0, 0, this.scale.width, this.scale.height / 2).setOrigin(0, 0);
        this.physics.add.existing(playerZone, true);
        this.physics.add.collider(this.player, playerZone, null,() => !this.physics.world.drawDebug);

        const enemyZone = this.add.zone(0, this.scale.height / 2, this.scale.width, this.scale.height / 2).setOrigin(0, 0);
        this.physics.add.existing(enemyZone, true);
        this.physics.add.collider(this.enemies, enemyZone);

        this.spawnWave(true)
    }
    private addInteractions() {
        this.physics.add.collider(this.player, this.groups.get(Dislike), (plr:Player, reaction:Dislike) => {
            plr.disliked(reaction)
            reaction.disableBody();
        });
        this.physics.add.overlap(this.player, this.groups.get(Like), (plr:Player, reaction:Like) => {
            reaction.disableBody();
            plr.liked(reaction)
        });
        this.physics.add.overlap(this.player.grazer, this.groups.get(Dislike), (grz: GameObjectWithBody , proj: Dislike) => {
            proj.grazed = this.time.delayedCall( 1000*grz.body.height/proj.body.speed, ()=>{
                this.toast.setPosition(proj.x,proj.y)
                this.toast.showMessage('Grazed!')
            });
            EventBus.emit('player:grazed')
        }, (grz, proj: Dislike) => !proj.grazed && this.player.isMoving); //actively avoiding

        this.physics.world.on('worldbounds', (body) => {
            if (Pooled.some(type => body.gameObject instanceof type))
                body.gameObject.disableBody(true, true);
        });

        this.physics.add.overlap(this.shields, this.groups.get(Projectile), (shield:Shield, proj:Projectile) => {
            shield.hit(proj)
            proj.disableBody(true, true);
        }, (s: Shield, p: Projectile) => s.absorbs(p))

        this.physics.add.overlap(this.enemies, this.groups.get(Projectile), (enemy:Enemy, proj:Projectile) => {
            const mismatchMul = enemy.hit(proj)
            this.spawnReactions(mismatchMul, enemy,proj)
            EventBus.emit('site:hit', mismatchMul);
            proj.disableBody(true, true);
        }, (e: Enemy) => e.active)
    }
    private addControls() {
        this.input.keyboard.on('keydown-Q',()=>this.player.updateBatch(this.player.batchSize-1));
        this.input.keyboard.on('keydown-E',()=>this.player.updateBatch(this.player.batchSize+1));
        this.input.on('wheel', (_, __, ___, deltaY:number) =>  this.player.updateBatch(this.player.batchSize-Math.sign(deltaY)));
        if (this.game.config.physics.arcade.debug)
            this.input.keyboard.on('keydown-P', (event) => {
                if (event.shiftKey) {
                    event.preventDefault();
                    this.physics.world.drawDebug = !this.physics.world.drawDebug;
                }
            });
    }
    private addEvents() {
        this.subs.on(EventBus,'batch:change', this.player.updateBatch, this.player);
        this.subs.on(EventBus,'site:finished', ({good, volume}) => { // TODO consider whether we can predict the last wave won't be enough to meet spread reqs and gameover sooner
            if (good)
                this.setGlobalSat(this.runStats.spread + volume);

            if (this.enemies.countActive() == 0) {
                if (this.runStats.waves >= Balance.MaxWaves || this.runStats.spread >= Balance.MinGlobalSpread) {
                    this.scene.pause()
                    window.setTimeout(() => { //can't use scene.time because it's paused
                        this.scene.stop()
                        this.changeScene('GameOver', this.runStats.spread < Balance.MinGlobalSpread)
                    }, 1000 / Balance.Speed)
                } else
                    this.spawnWave()
            }
        });
        this.time.addEvent({
            delay: 1000,
            loop: true,
            callback: () => EventBus.emit('time:seconds')
        });

        EventBus.emit('scene:ready', this);

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.subs.clear()
        });
    }

    private setGlobalSat(value: number) {
        this.runStats.spread = value;
        EventBus.emit('spread:changed', value);
    }

    private spawnReactions(failProb: number, src: Enemy, proj: Projectile) {
        const isGood = Phaser.Math.RND.frac() >= failProb;
        const reactCnt = randomRound(isGood, Phaser.Math.RND.frac(), src.alertness, AFFINITIES[src.affinity]['reactivity'], AFFINITIES[proj.affinity]['reactivity'])
        const type = isGood ? Like : Dislike;

        for(let i=0; i<reactCnt; i++) {
            this.time.delayedCall(Balance.ReactDelay * i, () => {
                if (!src?.body)
                    return;
                const reaction = <Reaction>this.groups.get(type).get()
                if (!reaction && this.physics.world.drawDebug)
                    console.warn(type, this.groups.get(type).countActive(), 'not enough');
                reaction?.launch(src.body.center, this.player.body.center, 1 - i%2)
            })
        }
    }

    private spawnWave(first?:boolean) {
        this.time.delayedCall(250, () => this.enemies.clear(true,true))
        this.time.delayedCall(500, () => {
            this.runStats.waves++
            EventBus.emit('waves:changed',this.runStats.waves)
            AFFINITIES.forEach((_, i: TAffinity) => {
                const enemy = new Enemy(this, this.scale.width / 4 * (i + 1), this.scale.height * 0.25,
                    first ? i : <TAffinity>Phaser.Math.RND.between(0,AFFINITIES.length-1))
                this.enemies.add(enemy);
                if (Phaser.Math.RND.frac()< 0.2 * this.runStats.waves)
                    enemy.addShield()
            })
        })
    }

    changeScene(which = 'GameOver', lost: boolean) {
        const results = this.registry.get('statsMgr').getRunSummary(lost)
        this.scene.start(which, results)
    }
}
