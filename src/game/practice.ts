/** Arcade bonuses sit above the simulation's one-time base awards. */
export const CHAIN_SECONDS = 30;
export const SWEEP_BONUS = 250;

export class PracticeRound {
  private cleared = new Set<string>();
  private chain = 0;
  private best = 0;
  private remaining = 0;
  private uses = 0;
  private bonus = 0;
  private sweep = false;
  private lastAward = 0;
  private awardAge = Infinity;

  // Advance on simulation ticks only. Race penalties and wall time never enter
  // this clock, including when a dialog or graphics recovery pauses the game.
  tick(dt: number) {
    this.awardAge += dt;
    this.remaining = Math.max(0, this.remaining - dt);
    if (this.remaining < 1e-8) this.chain = this.remaining = 0;
  }

  spend(count: number) { this.uses += count; }

  // A tick may clear multiple pads. Process each new ID exactly once, even
  // when later snapshots contain the same IDs in a different order.
  award(ids: readonly string[], total: number, capacity: number) {
    let points = 0;
    for (const id of ids) {
      if (this.cleared.has(id) || this.cleared.size >= total) continue;
      this.cleared.add(id);
      this.chain++;
      this.best = Math.max(this.best, this.chain);
      this.remaining = CHAIN_SECONDS;
      const extra = (this.chain - 1) * 100;
      this.bonus += extra;
      points += 100 + extra;
      if (this.cleared.size === total && this.uses <= capacity) {
        this.sweep = true;
        this.bonus += SWEEP_BONUS;
        points += SWEEP_BONUS;
      }
    }
    if (points) {
      this.lastAward = points;
      this.awardAge = 0;
    }
    return points;
  }

  snapshot() {
    return {
      chain: this.chain, best: this.best, remaining: this.remaining, uses: this.uses,
      bonus: this.bonus, sweep: this.sweep, award: this.awardAge < 1.5 ? this.lastAward : 0,
    };
  }
}

export type PracticeStats = ReturnType<PracticeRound['snapshot']>;
