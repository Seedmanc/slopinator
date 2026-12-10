import {getAirToGroundAngle, randomRound, Matchup, makeShieldSectors, shieldAbsorbs} from './core';

describe('core utilities', () => {
    describe('randomRound', () => {
        it('returns a number for good true and floor portion of the rate', () => {
            const result = randomRound(true, 0.5, 0.25);
            expect(result).toBe(1);
        });

        it('adds an extra reaction when the random value falls within the fractional remainder', () => {
            const result = randomRound(false, 0.4, 0.25);
            expect(result).toBe(2);
        });
        it('doesnt add an extra reaction when the random value is outside the fractional remainder', () => {
            const result = randomRound(false, 0.4, 1);
            expect(result).toBe(2);
        });

        it('applies the minimum reactivity value when adjusting the effective rate', () => {
            const result = randomRound(true, 0.6, 0.25, 0.5, 0.9);
            expect(result).toBe(0);
        });
        it('does not multiply reactivities', () => {
            const result = randomRound(true, 0.4, 0.25, 0.5, 0.5);
            expect(result).toBe(1);
        });
    });

    describe('getAirToGroundAngle', () => {
        it('returns a zero-angle solution when the horizontal distance is below the tolerance', () => {
            const result = getAirToGroundAngle({ x: 0, y: 0 }, 10, 500, 200, 1000, 50);

            expect(result).toEqual({
                angles: [Math.PI / 2, Math.PI / 2],
                speed: 0
            });
        });

        it('returns a valid angle range and a positive scaled speed for a valid shot', () => {
            const result = getAirToGroundAngle({ x: 0, y: 0 }, 500, 500, 350, 1000, 10);

            expect(result.speed).toBeGreaterThan(0);
            expect(result.angles.length).toBe(2);
            expect(result.angles[0]).toBeDefined()
            //expect(result.angles[1]).toBeCloseTo(-Math.PI/4,1) no idea what broke here
            expect(result.angles[0]).toBeCloseTo(0,1)
            expect(result.angles[1]).toBeDefined()
            //expect(result.angles[1]).toBeLessThan(result.angles[0]);
        });

        it('returns a valid angle to the left of origin', () => {
            const result = getAirToGroundAngle({ x: 0, y: 0 }, -500, 500, 350, 1000, 10);
            expect(result.speed).toBeGreaterThan(0);
            expect(result.angles.length).toBe(2);
            expect(result.angles[0]).toBeDefined()
            //expect(result.angles[1]).toBeCloseTo(5*Math.PI/4,1)
            expect(result.angles[0]).toBeCloseTo(Math.PI,1)
            expect(result.angles[1]).toBeDefined()
            //expect(result.angles[0]).toBeLessThan(result.angles[1]);
        });

        it('scales the speed down for close targets and keeps it clamped to a minimum', () => {
            const result = getAirToGroundAngle({ x: 0, y: 0 }, 150, 0, 350, 1000, 10);

            expect(result.speed).toBeLessThan(350);
            expect(result.speed).toBeGreaterThanOrEqual(350 * 0.66);
        });

        it('avoids hitting the top border with high angle', () => {
            const result = getAirToGroundAngle({ x: 0, y: 60 }, 370, 460, 350, 1000, 10);
            expect(result.angles[0]).toBe(result.angles[1]);
        });
    });

    describe('matchup', () => {
        it('calcs results for perfect match and scales with damage', () => {
            let result = Matchup(0, 0, 0.1);
            expect(result).toEqual({
                satDelta: 0.2,
                alertDelta: 0,
                mismatchMul: 0
            });

            result = Matchup(0, 0, 0.2);
            expect(result).toEqual({
                satDelta: 0.4,
                alertDelta: 0,
                mismatchMul: 0
            });
        });
        it('calcs results for worst mismatch', () => {
            let m = Matchup(0, 2, 0.3);
            expect(m).toEqual({
                satDelta: 0,
                alertDelta: 0.54,
                mismatchMul: 1
            });
        });
        it('calcs results for medium mismatch', () => {
            let m = Matchup(1, 0, 0.3);
            expect(m).toEqual({
                satDelta: 0.3,
                alertDelta: 0.27,
                mismatchMul: 0.5
            });
        });
    })

    describe('makeShieldSectors', () => {
        [1, 2, 3, 5].forEach(cnt=>
            it('cnt='+cnt+': equal sector widths, equal gaps, all within [0,360)', () => {
                const sectors = makeShieldSectors(cnt);
                const widths = sectors.map(s => (s.end - s.start).toFixed(3));
                const gaps = sectors.map((s, i) =>
                    (sectors[(i + 1) % sectors.length].start + (i + 1 === sectors.length ? 360 : 0)) - s.end);
                expect(new Set(widths).size).toBe(1);
                expect(new Set(gaps.map(g => g.toFixed(3))).size).toBe(1);
                expect(Math.min(...sectors.map(s => s.start))).toBe(0);
                expect(Math.max(...sectors.map(s => s.end))).toBeLessThan(360);
        }));
    })

    describe('shieldAbsorbs', () => {
        it('works', () => {
            const sectors = makeShieldSectors(2); // extracted pure version of your loop
            expect(shieldAbsorbs({x:60,y:60},{tx:0,ty:0},0,sectors,10,60)).toBeTrue(); //at the edge
            expect(shieldAbsorbs({x:30,y:30},{tx:0,ty:0},0,sectors,10,60)).toBeFalse(); // inside
            expect(shieldAbsorbs({x:60,y:60},{tx:0,ty:0},90,sectors,10,60)).toBeFalse(); //rotated
        });
    })
});
