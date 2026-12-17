import { getFlag, loadRemoteFlags } from '../config/flags';
import { isBelowMinimum, needsUpdate } from '../features/update/version';
import { setAnalyticsOptOut, setAnalyticsProvider, track } from '../utils/analytics';

const reply = (body: unknown) => (async () => ({ ok: true, json: async () => body })) as unknown as typeof fetch;
const offline = (async () => {
  throw new TypeError('offline');
}) as unknown as typeof fetch;

describe('flags', () => {
  it('uses defaults offline and remote values when available', async () => {
    await loadRemoteFlags('u', offline);
    expect(getFlag('map')).toBe(false);
    await loadRemoteFlags('u', reply({ map: true, unknown: true }));
    expect(getFlag('map')).toBe(true);
  });
});

describe('minimum version', () => {
  it('blocks only below the minimum, never offline', async () => {
    expect(isBelowMinimum('1.2.0', '1.10.0')).toBe(true);
    expect(isBelowMinimum('2.0', '1.9.9')).toBe(false);
    await expect(needsUpdate('u', '1.0.0', reply({ minimumMobileVersion: '1.1.0' }))).resolves.toBe(true);
    await expect(needsUpdate('u', '1.0.0', offline)).resolves.toBe(false);
  });
});

describe('analytics', () => {
  it('drops unlisted properties and respects opt-out at once', () => {
    const provider = jest.fn();
    setAnalyticsProvider(provider);
    track('report_submitted', { hasPhoto: true, note: 'secret' } as never);
    setAnalyticsOptOut(true);
    track('app_opened');
    expect(provider.mock.calls).toEqual([['report_submitted', { hasPhoto: true }]]);
  });
});
