import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { usePushRegistration } from '../hooks/usePushRegistration';

type HookReturn = ReturnType<typeof usePushRegistration>;

function Harness({ onRender }: { onRender: (value: HookReturn) => void }) {
  // New inline functions on every render, as a careless caller would pass.
  onRender(usePushRegistration({ apiRegisterFn: async () => {}, apiOptOutFn: async () => {} }));
  return null;
}

describe('usePushRegistration stability', () => {
  it('returns the same callbacks across renders', async () => {
    const seen: HookReturn[] = [];
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Harness onRender={(v) => seen.push(v)} />);
    });
    await act(async () => {
      tree.update(<Harness onRender={(v) => seen.push(v)} />);
    });

    const first = seen[0]!;
    const last = seen[seen.length - 1]!;
    for (const key of ['register', 'unregister', 'optOut', 'optIn', 'refresh'] as const) {
      expect(last[key]).toBe(first[key]);
    }
  });
});
