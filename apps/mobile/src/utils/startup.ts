/** Time from this module first being evaluated to the first screen being interactive. */
const startedAt = Date.now();
let reported: number | null = null;

export function markInteractive(log: (message: string) => void = console.log): number {
  if (reported === null) {
    reported = Date.now() - startedAt;
    log(`[startup] js-to-interactive ${reported}ms`);
  }
  return reported;
}
