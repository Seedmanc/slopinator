import {Balance} from "./const/Balance";
import {Config} from "./main";

describe('pool size', () => {
    it('enough for max batch at longest travel dist for bullets', () => {
        const lifetime = Math.sqrt((<number>Config.width)**2 + (<number>Config.height)**2) / Balance.ProjSpeed; // diagonal of game area
        const inflight = Balance.MaxBatchSize * lifetime * Balance.FireRate / Math.sqrt(Balance.MaxBatchSize)
        expect(inflight).toBeLessThan(Balance.ProjPoolSize);
    });
});
