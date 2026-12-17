import { checkDeviceIntegrity } from '../features/security/integrity';

jest.mock('jail-monkey', () => ({ isJailBroken: () => false }));

describe('checkDeviceIntegrity', () => {
  it('disables biometrics only when compromised, and fails open', () => {
    expect(checkDeviceIntegrity(() => true)).toEqual({ compromised: true, allowBiometrics: false });
    expect(checkDeviceIntegrity(() => false).allowBiometrics).toBe(true);
    expect(
      checkDeviceIntegrity(() => {
        throw new Error('native module missing');
      }).compromised,
    ).toBe(false);
  });
});
