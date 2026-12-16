import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';

/**
 * Blocks screenshots while mounted (FLAG_SECURE on Android) and reports when
 * the app is not active so the caller can cover its content in the switcher.
 */
export function useScreenProtection(enabled: boolean): { obscured: boolean } {
  const [obscured, setObscured] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    void ScreenCapture.preventScreenCaptureAsync('protected-screen');
    const subscription = AppState.addEventListener('change', (next) => setObscured(next !== 'active'));
    return () => {
      subscription.remove();
      setObscured(false);
      void ScreenCapture.allowScreenCaptureAsync('protected-screen');
    };
  }, [enabled]);

  return { obscured };
}
