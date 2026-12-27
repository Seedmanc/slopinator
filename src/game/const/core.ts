import Phaser from "phaser";
import {AFFINITIES, TAffinity} from "./Affinity";
import Projectile from "../models/Projectile";
import {Dislike, Like} from "../models/Reaction";
import {Balance} from "./Balance";
import Vector2Like = Phaser.Types.Math.Vector2Like;
import UIPlugin from "phaser4-rex-plugins/templates/ui/ui-plugin";
import LineProgressCanvas = UIPlugin.LineProgressCanvas;

export const Pooled = [Projectile, Dislike, Like];
export type TPooled = typeof Pooled[number];

export const randomRound = (good: boolean, random: number, alertness: number, ownReactivity = 1, projReactivity = 1): number => {
    let adjusted = (Balance.BaseReactRate + (good ? -1 : 1) * alertness);
    adjusted *= Math.min(ownReactivity,projReactivity)
    let reactionCount = Math.max(0, Math.floor(adjusted))
    if (random <= adjusted - reactionCount) {
        reactionCount++
    }
    return reactionCount;
}

export function getAirToGroundAngle({x,y}, tx,ty, speed, gravity, tol) {
    const dx = tx - x; const dy = y - ty;
    if (Math.abs(dx) <= tol)
        return {angles:[Math.PI/2, Math.PI/2], speed:0};
    speed = speed * Phaser.Math.Clamp((Math.abs(dx)-200)/200+0.5,0.66,1.4) // smaller arc when tgt close, higher further away
    const v2 = speed ** 2; const v4 = speed ** 4;
    const x2 = dx * dx;
    let root = v4 - gravity * (gravity * x2 + 2 * dy * v2);
    if (root < 0) root = 0;
    const sqrtRoot = Math.sqrt(root);
    const gx = gravity * dx;
    const offset = dx < 0 ?
        Math.PI : 0;
    const lowAngle =-Math.atan((v2 - sqrtRoot) / gx) + offset;
    let highAngle = -Math.atan((v2 + sqrtRoot) / gx) + offset;
    if (speed**2 * Math.sin(highAngle)**2/(2*gravity)+ 10 >= y ) // would've hit top border
        highAngle = lowAngle
    return {angles:[lowAngle, highAngle], speed};
}

export const Matchup = (tgtAff: TAffinity, projAff: TAffinity, dmg: number): {satDelta: number, alertDelta: number, mismatchMul: number} => {
    const mismatch = Math.abs(tgtAff - projAff)
    const maxType = AFFINITIES.length-1
    return {
        satDelta: (maxType - mismatch) * dmg,
        alertDelta: 0.9 * mismatch * dmg,
        mismatchMul: mismatch/maxType
    }
}
export type Sector = {start: number, end: number};
export function makeShieldSectors(cnt: number): Sector[] {
    const results = [];
    const bias = 20/cnt; const angle = 360/cnt/2;
    for (let i=0; i<cnt*2; i++) {
        if (!(i % 2)) {
            let start = i*angle; let end = (i+1)*angle+bias
            results.push({start, end})
        }
    }
    return results;
}

export const shieldAbsorbs = ({x, y}: Vector2Like, {tx, ty}, angle: number, sectors: Sector[], thick: number, bodyRadius: number) => {
    const rad = Phaser.Math.Angle.Between(tx,ty, x,y);
    //const angularRadius =  Phaser.Math.RadToDeg(2*Math.atan(projRadius / this.body.radius)); TODO account for proj size
    let hitAngleDeg = Phaser.Math.RadToDeg(rad);
    hitAngleDeg = Phaser.Math.Wrap(hitAngleDeg - angle, 0, 360);
    const dist = Phaser.Math.Distance.Between(x,y, tx,ty)
    return dist >= bodyRadius - thick && sectors.some(({start,end}) => hitAngleDeg >= start && hitAngleDeg < end);
}

export function seconds2time(seconds: number = 0): string {
    const m = Math.floor(seconds / 60);
    const s = String(seconds % 60).padStart(2, '0');
    return (m != 0 ? `${m}m` : '') + `${s}s`
}
export function makeBar(scene, x,y, w,h, val, clr: string,trkclr=clr): LineProgressCanvas  {
    return scene.add['rexLineProgressCanvas'](x, y, w,h, clr, val, {
        trackColor: '#000000', trackStrokeColor: trkclr //, valuechangeCallback:nullvaluechangeCallback is useless but w/o it I get TS2345
    });
}
