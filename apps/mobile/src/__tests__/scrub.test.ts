import { scrub } from '../utils/scrub';

describe('scrub', () => {
  it('redacts tokens, emails and coordinates', () => {
    const out = JSON.stringify(
      scrub({
        note: 'Bearer abc.def user@example.com at 6.524400, 3.379200 password=hunter2',
        deviceToken: 'ExponentPushToken[xyz]',
        nested: [{ latitude: 6.5244 }],
        error: new Error('failed for someone@example.com'),
      }),
    );
    for (const secret of ['abc.def', 'user@example.com', '6.524400', 'hunter2', 'xyz', '6.5244', 'someone@']) {
      expect(out).not.toContain(secret);
    }
  });
});
