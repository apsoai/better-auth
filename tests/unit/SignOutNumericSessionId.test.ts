/**
 * Sign-out against an API whose session ids are integers.
 *
 * The Apso platform keys its auth tables with serial integers, where a
 * generated service uses uuids. Better Auth signs a user out by deleting the
 * session by token, and signs them out everywhere by deleting each of the
 * user's sessions. The rows below have the platform's shape; ids, tokens and
 * addresses are made up.
 */

import * as path from 'path';
import { ApsoAdapterFactory } from '../../src/adapter/ApsoAdapterFactory';
import { AdapterError } from '../../src/types';
import { FakeCrudApi } from './fakeCrudApi';

const BASE = 'https://api.example.com';
const TOKEN = 'Zp3kQ9vXw2Lr7TnB5mYc8HsJ4aGfP6dQ';
const OTHER_TOKEN = 'Hs4JaGfP6dQZp3kQ9vXw2Lr7TnB5mYc8';

const DAY_MS = 24 * 60 * 60 * 1000;

function setup() {
  const session = (id: number, token: string, userId: number) => ({
    id,
    created_at: '2026-11-16T20:55:01.000Z',
    updated_at: '2026-11-16T20:55:01.000Z',
    expiresAt: '2026-11-23T20:55:01.000Z',
    token,
    ipAddress: '203.0.113.7',
    userAgent: 'jest',
    userId,
  });
  const api = new FakeCrudApi(BASE, {
    sessions: [
      session(4812, TOKEN, 136),
      session(4813, OTHER_TOKEN, 136),
      session(4814, 'B5mYc8HsJ4aGfP6dQZp3kQ9vXw2Lr7Tn', 72),
    ],
  });
  const adapter = ApsoAdapterFactory.createAdapter({ baseUrl: BASE }) as any;
  api.mount(adapter);
  return { api, adapter };
}

describe('sign-out when session ids are integers', () => {
  test('deleting a session by token deletes its row', async () => {
    const { api, adapter } = setup();

    await adapter.delete({
      model: 'session',
      where: [{ field: 'token', value: TOKEN }],
    });

    expect(api.writesTo('sessions')).toEqual(['DELETE /sessions/4812']);
    expect(api.tables['sessions']!.map(r => r.id)).toEqual([4813, 4814]);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  /**
   * Finds session 4812 by token, refreshes it by the id the find returned and
   * checks the one write it sends. The expiry is relative to the clock, so the
   * test passes on any run date.
   */
  async function refreshFoundSession(runTime: number) {
    const { api, adapter } = setup();
    const expiresAt = new Date(runTime + 7 * DAY_MS);
    const found = await adapter.findOne({
      model: 'session',
      where: [{ field: 'token', value: TOKEN }],
    });

    await adapter.update({
      model: 'session',
      where: { id: found.id },
      update: { expiresAt },
    });

    expect(api.writesTo('sessions')).toHaveLength(1);
    expect(api.writesTo('sessions')[0]).toMatch(/ \/sessions\/4812$/);
    const sessionWrites = api.writes.filter(r =>
      r.url.startsWith(`${BASE}/sessions/`)
    );
    expect(sessionWrites).toHaveLength(1);
    expect(JSON.parse(JSON.stringify(sessionWrites[0]!.body))).toEqual(
      expect.objectContaining({ expiresAt: expiresAt.toISOString() })
    );
    const row = api.tables['sessions']!.find(r => r.id === 4812);
    expect(row!.expiresAt).toBe(expiresAt.toISOString());
  }

  test('[120.1] a session found by token is refreshed by the id it came back with, after 2026-12-01', async () => {
    const runTime = Date.now();
    expect(runTime).toBeGreaterThan(Date.parse('2026-12-01T00:00:00.000Z'));
    await refreshFoundSession(runTime);
  });

  test('[120.2] a session update whose expiresAt is in the past is refused', async () => {
    const { api, adapter } = setup();
    const runTime = Date.now();
    const pastExpiry = new Date(runTime - DAY_MS);

    const result = adapter.update({
      model: 'session',
      where: { id: 4812 },
      update: { expiresAt: pastExpiry },
    });

    await expect(result).rejects.toBeInstanceOf(AdapterError);
    await expect(result).rejects.toThrow(
      new Error('Session update validation failed')
    );
    expect(api.writesTo('sessions')).toEqual([]);
  });

  test('[120.3] a session found by token is refreshed when the clock is far in the future', async () => {
    const clock = new Date('2030-06-01T00:00:00.000Z');
    jest.useFakeTimers({ now: clock });
    const runTime = Date.now();
    expect(runTime).toBe(clock.getTime());
    await refreshFoundSession(runTime);
  });

  test('[120.4] the unit suite discovers the session expiry tests', () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const config = require('../../jest.config.js');
    const unit = config.projects.find(
      (p: { displayName?: string }) => p.displayName === 'unit'
    );
    const rootDir = path.resolve(__dirname, '../..');
    const relative = path
      .relative(rootDir, __filename)
      .split(path.sep)
      .join('/');
    expect(unit.testMatch).toContain('<rootDir>/tests/unit/**/*.test.ts');
    expect(relative).toMatch(/^tests\/unit\/.+\.test\.ts$/);
    expect(
      unit.testPathIgnorePatterns.map((s: string) =>
        s.replace('<rootDir>/', '')
      )
    ).not.toContain(relative);
  });

  test('an empty id is still refused', async () => {
    const { adapter } = setup();
    await expect(adapter.sessionOperations.deleteSession('')).rejects.toThrow(
      'Session ID must be a non-empty string'
    );
    await expect(
      adapter.sessionOperations.deleteSession(undefined)
    ).rejects.toThrow('Session ID must be a non-empty string');
  });
});
