import { hasSeenOnboarding, markOnboardingSeen, resetOnboarding } from '../features/onboarding/onboardingStore';

const fake = () => {
  const data = new Map<string, string>();
  return {
    getItemAsync: async (k: string) => data.get(k) ?? null,
    setItemAsync: async (k: string, v: string) => void data.set(k, v),
    deleteItemAsync: async (k: string) => void data.delete(k),
  };
};

describe('onboardingStore', () => {
  it('shows onboarding once until reset', async () => {
    const storage = fake();
    expect(await hasSeenOnboarding(storage)).toBe(false);
    await markOnboardingSeen(storage);
    expect(await hasSeenOnboarding(storage)).toBe(true);
    await resetOnboarding(storage);
    expect(await hasSeenOnboarding(storage)).toBe(false);
  });
});
