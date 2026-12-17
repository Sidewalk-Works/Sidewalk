import JailMonkey from 'jail-monkey';

export interface DeviceIntegrity {
  compromised: boolean;
  /** False on compromised devices: don't offer biometric shortcuts there. */
  allowBiometrics: boolean;
}

/** Advisory only. A failed check counts as not compromised so nobody is locked out. */
export function checkDeviceIntegrity(isJailBroken: () => boolean = () => JailMonkey.isJailBroken()): DeviceIntegrity {
  let compromised = false;
  try {
    compromised = isJailBroken();
  } catch {
    compromised = false;
  }
  return { compromised, allowBiometrics: !compromised };
}
