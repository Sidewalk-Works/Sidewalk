import { scrub } from './scrub';

/** The single place errors are logged or reported from. Add any reporter here. */
export function reportError(...values: unknown[]): void {
  console.error(...values.map((v) => scrub(v)));
}
