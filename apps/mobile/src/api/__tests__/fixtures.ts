export const user = { id: 'u1', email: 'ada@example.com', displayName: 'Ada', role: 'CITIZEN' as const };

type Reply = { status: number; body?: unknown };

/** Fetch fake: each "METHOD /path" has a queue of replies; the last one repeats. */
export function mockFetch(routes: Record<string, Reply[]>) {
  return jest.fn(async (url: string, init?: RequestInit) => {
    const key = `${init?.method} ${url.replace(/^.*\/api\/v1/, '')}`;
    const queue = routes[key];
    if (!queue) throw new Error(`unexpected request: ${key}`);
    const reply = queue.length > 1 ? queue.shift()! : queue[0]!;
    return { status: reply.status, ok: reply.status < 300, json: async () => reply.body } as Response;
  });
}
