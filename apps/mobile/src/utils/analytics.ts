/** Every event and the only values it may carry. No free text. */
export interface EventCatalogue {
  app_opened: Record<string, never>;
  signup_completed: Record<string, never>;
  report_submitted: { hasPhoto: boolean };
  push_opt_changed: { optedOut: boolean };
}

const ALLOWED: { [E in keyof EventCatalogue]: readonly string[] } = {
  app_opened: [],
  signup_completed: [],
  report_submitted: ['hasPhoto'],
  push_opt_changed: ['optedOut'],
};

export type Provider = (event: string, properties: Record<string, boolean>) => void;

let provider: Provider = () => {};
let optedOut = false;

export const setAnalyticsProvider = (next: Provider) => {
  provider = next;
};
export const setAnalyticsOptOut = (value: boolean) => {
  optedOut = value;
};
export const isAnalyticsOptedOut = () => optedOut;

export function track<E extends keyof EventCatalogue>(event: E, properties?: EventCatalogue[E]): void {
  if (optedOut || !(event in ALLOWED)) return;
  const clean = Object.fromEntries(
    Object.entries((properties ?? {}) as Record<string, unknown>).filter(
      (entry): entry is [string, boolean] => ALLOWED[event].includes(entry[0]) && typeof entry[1] === 'boolean',
    ),
  );
  provider(event, clean);
}
