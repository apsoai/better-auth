/**
 * Issue 130: the adapter sends PostgREST list queries only.
 *
 * Each test drives ApsoAdapterFactory.createAdapter with a mocked global
 * fetch and checks the request URL and headers at the fetch boundary, and
 * the row or null that the adapter returns. The test names start with the
 * scenario IDs of features/130.feature.
 */

import { ApsoAdapterFactory } from '../../src/adapter/ApsoAdapterFactory';
import { AdapterError } from '../../src/types';
import { BASE, CASES, KEY, OAUTH_STATE, PHONE } from './listCases';

const STORED_TOKEN = 'Zp3kQ9vXw2Lr7TnB5mYc8HsJ4aGfP6dQ';
const OTHER_TOKEN = 'Xr8mQ2vLw9Kt4TnB5mYc8HsJ4aGfP6dZ';
const EMAIL = 'Maria.Lopez+Billing@Example.COM';

interface Sent {
  url: string;
  headers: Record<string, string>;
}

const realFetch = global.fetch;
let sent: Sent[];

/** Records each request and answers each one with `body` as JSON. */
function mockFetch(body: unknown = []): void {
  sent = [];
  global.fetch = jest.fn(async (url: any, init: any = {}) => {
    const headers: Record<string, string> = {};
    new Headers(init.headers).forEach((v, k) => (headers[k] = v));
    sent.push({ url: String(url), headers });
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as any;
}

afterEach(() => {
  global.fetch = realFetch;
});

const adapter = (options: Record<string, unknown> = {}): any =>
  ApsoAdapterFactory.createAdapter({ baseUrl: BASE, apiKey: KEY, ...options });

/** The error createAdapter throws, or a failure when it throws none. */
function creationError(options: Record<string, unknown>): AdapterError {
  try {
    adapter(options);
  } catch (error) {
    return error as AdapterError;
  }
  throw new Error('createAdapter did not throw');
}

/** A session row that has not expired, stored with `token`. */
const sessionRow = (token: string) => ({
  id: 4812,
  userId: 21,
  token,
  expiresAt: new Date(Date.now() + 7 * 24 * 3600_000).toISOString(),
  createdAt: new Date(Date.now() - 3600_000).toISOString(),
  updatedAt: new Date(Date.now() - 3600_000).toISOString(),
});

describe('issue 130: PostgREST list queries only', () => {
  test('[130.1] finds a user by email with a PostgREST filter and no queryDialect option', async () => {
    mockFetch([]);
    await adapter().findOne({
      model: 'user',
      where: [{ field: 'email', value: EMAIL }],
    });
    expect(sent.map(r => r.url)).toEqual([
      `${BASE}/users?email=ilike.maria.lopez%2Bbilling%40example.com&limit=1`,
    ]);
    expect(sent[0]!.headers['x-crud-dialect']).toBe('postgrest');
  });

  test('[130.2] finds a verification token by identifier with a PostgREST filter', async () => {
    mockFetch([]);
    await adapter().findOne({
      model: 'verification',
      where: [{ field: 'identifier', value: EMAIL }],
    });
    expect(sent.map(r => r.url)).toEqual([
      `${BASE}/verifications?identifier=eq.maria.lopez%2Bbilling%40example.com&limit=1`,
    ]);
    expect(sent[0]!.url).not.toContain('||');
  });

  test('[130.3] sends X-Crud-Dialect postgrest on a list request with no filter', async () => {
    mockFetch([]);
    await adapter().findMany({
      model: 'verification',
      where: [{ field: 'identifier', value: OAUTH_STATE }],
    });
    expect(sent.map(r => r.url)).toEqual([
      `${BASE}/verifications?limit=100&order=id.asc`,
    ]);
    expect(sent[0]!.headers['x-crud-dialect']).toBe('postgrest');
  });

  test('[130.4] rejects a config that sets queryDialect to nestjsx', () => {
    const error = creationError({ queryDialect: 'nestjsx' });
    expect(error).toBeInstanceOf(AdapterError);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.details.errors.map((e: any) => e.field)).toContain(
      'queryDialect'
    );
    expect(error.message).toContain('queryDialect was removed');
  });

  test('[130.7] rejects a config that sets queryDialect to postgrest', () => {
    const error = creationError({ queryDialect: 'postgrest' });
    expect(error).toBeInstanceOf(AdapterError);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.details.errors.map((e: any) => e.field)).toContain(
      'queryDialect'
    );
  });

  test('[130.4] rejects queryDialect undefined after the same config was accepted', () => {
    // JSON.stringify drops a key whose value is undefined, so the validation
    // cache holds the earlier success under the same key.
    adapter();
    const error = creationError({ queryDialect: undefined });
    expect(error.details.errors.map((e: any) => e.field)).toContain(
      'queryDialect'
    );
  });

  test('[130.5] quotes the value +15551234567 so that the server reads it as text', async () => {
    mockFetch([]);
    await adapter().findOne({
      model: 'verification',
      where: [{ field: 'identifier', value: PHONE }],
    });
    expect(sent.map(r => r.url)).toEqual([
      `${BASE}/verifications?and=(identifier.eq.%22%2B15551234567%22)&limit=1`,
    ]);
  });

  test.each(CASES)(
    '[130.8] sends no nestjsx query parameter: $name',
    async ({ run, url }) => {
      mockFetch([]);
      await run(adapter());
      expect(sent.map(r => r.url)).toEqual([url]);
      for (const request of sent) {
        const params = [...new URL(request.url).searchParams.keys()];
        expect(params).not.toContain('filter');
        expect(params).not.toContain('page');
        expect(params).not.toContain('sort');
        expect(request.headers['x-crud-dialect']).toBe('postgrest');
      }
    }
  );

  test('[130.6] returns no session for a token that matches no row', async () => {
    mockFetch([sessionRow(STORED_TOKEN)]);
    const session = await adapter().findOne({
      model: 'session',
      where: [{ field: 'token', value: OTHER_TOKEN }],
    });
    expect(sent.map(r => r.url)).toEqual([
      `${BASE}/sessions?token=eq.${OTHER_TOKEN}&limit=1`,
    ]);
    expect(session).toBeNull();
  });

  test('[130.6] returns no session for a token that differs only in case', async () => {
    mockFetch([sessionRow(STORED_TOKEN)]);
    const session = await adapter().findOne({
      model: 'session',
      where: [{ field: 'token', value: STORED_TOKEN.toLowerCase() }],
    });
    expect(session).toBeNull();
  });

  test.each(['array', 'page'])(
    '[130.6] rejects a session without token in a %s response',
    async shape => {
      const { token: _token, ...row } = sessionRow(STORED_TOKEN);
      const rows = [{ ...row, sessionToken: STORED_TOKEN }];
      mockFetch(shape === 'array' ? rows : { data: rows });
      const session = await adapter().findOne({
        model: 'session',
        where: [{ field: 'token', value: STORED_TOKEN }],
      });
      expect(session).toBeNull();
    }
  );

  test('[130.9] returns the session whose token matches the requested token', async () => {
    mockFetch([sessionRow(STORED_TOKEN)]);
    const session = await adapter().findOne({
      model: 'session',
      where: [{ field: 'token', value: STORED_TOKEN }],
    });
    expect(session).toMatchObject({ token: STORED_TOKEN });
  });

  test('[130.9] reads the matching session from a { data: [] } page too', async () => {
    mockFetch({
      data: [sessionRow(OTHER_TOKEN), sessionRow(STORED_TOKEN)],
      count: 2,
      total: 2,
      page: 1,
      pageCount: 1,
    });
    const session = await adapter().findOne({
      model: 'session',
      where: [{ field: 'token', value: STORED_TOKEN }],
    });
    expect(session).toMatchObject({ token: STORED_TOKEN });
  });
});

/** A verification row that has not expired, stored with `identifier`. */
const verificationRow = (identifier: string) => ({
  id: 977,
  identifier,
  value: 'user-21',
  expiresAt: new Date(Date.now() + 3600_000).toISOString(),
  createdAt: new Date(Date.now() - 60_000).toISOString(),
  updatedAt: new Date(Date.now() - 60_000).toISOString(),
});

describe('issue 130 review: verification lookup by token', () => {
  test('returns no verification when the row identifier differs from the token', async () => {
    mockFetch([verificationRow(OTHER_TOKEN)]);
    const verification = await adapter().findOne({
      model: 'verification',
      where: [{ field: 'token', value: STORED_TOKEN }],
    });
    expect(sent.map(r => r.url)).toEqual([
      `${BASE}/verifications?identifier=eq.${STORED_TOKEN}&limit=1`,
    ]);
    expect(verification).toBeNull();
  });

  test('returns the verification whose identifier matches the token', async () => {
    mockFetch({
      data: [verificationRow(OTHER_TOKEN), verificationRow(STORED_TOKEN)],
    });
    const verification = await adapter().findOne({
      model: 'verification',
      where: [{ field: 'token', value: STORED_TOKEN }],
    });
    expect(verification).toMatchObject({ identifier: STORED_TOKEN });
  });
});
