/**
 * The URL of every filtered list request, checked at the fetch boundary.
 *
 * The adapter sends the PostgREST query syntax only, with the
 * `X-Crud-Dialect: postgrest` header. A service that accepts the PostgREST
 * syntax only answers 400 to a nestjsx parameter, and the Apso platform
 * server reads both syntaxes.
 *
 * findMany and count read their rows through the bulk matcher
 * (BulkOperations.findMatching) since 2.0.23: pages of 100 in id order,
 * narrowed on the server only by values the service compares reliably.
 *
 * The lookups and their URLs are in listCases.ts.
 */

import { ApsoAdapterFactory } from '../../src/adapter/ApsoAdapterFactory';
import {
  candidatesUrl,
  guardQuery,
  listUrl,
  scanUrl,
} from '../../src/query/listUrl';
import { normalizeWhere } from '../../src/query/whereMatcher';
import {
  type Adapter,
  BASE,
  CASES,
  DIGIT_TOKEN,
  GOOGLE_SUB,
  KEY,
  SESSION_TOKEN,
} from './listCases';

describe('list request URLs', () => {
  const realFetch = global.fetch;
  let sent: Array<{ url: string; headers: Record<string, string> }>;

  function mockFetch() {
    sent = [];
    global.fetch = jest.fn(async (url: any, init: any = {}) => {
      const headers: Record<string, string> = {};
      new Headers(init.headers).forEach((v, k) => (headers[k] = v));
      sent.push({ url: String(url), headers });
      // No rows: each lookup ends after its first request.
      return new Response('[]', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;
  }
  afterEach(() => {
    global.fetch = realFetch;
  });

  const adapter = (options: Record<string, unknown> = {}): Adapter =>
    ApsoAdapterFactory.createAdapter({
      baseUrl: BASE,
      apiKey: KEY,
      ...options,
    });

  describe.each([
    ['default authHeader', {}, 'authorization', `Bearer ${KEY}`],
    ["authHeader 'x-api-key'", { authHeader: 'x-api-key' }, 'x-api-key', KEY],
  ])('%s', (_, options, header, credential) => {
    test.each(CASES)('$name', async ({ run, url }) => {
      mockFetch();
      await run(adapter(options));
      expect(sent.map(r => r.url)).toEqual([url]);
      expect(sent[0]!.headers['x-crud-dialect']).toBe('postgrest');
      expect(sent[0]!.headers[header]).toBe(credential);
      // No request may carry a nestjsx parameter.
      const params = [...new URL(sent[0]!.url).searchParams.keys()];
      expect(params).not.toEqual(
        expect.arrayContaining([
          expect.stringMatching(/^(filter|page|s|join|sort|fields)$/),
        ])
      );
    });
  });

  describe('paging, response shape and in-memory matching', () => {
    test('accounts page with offset', async () => {
      // 100 rows per page until a short page: the second request skips 100.
      sent = [];
      const page = Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        userId: 21,
        accountId: `gh-${i}`,
        providerId: 'github',
      }));
      global.fetch = jest.fn(async (url: any) => {
        sent.push({ url: String(url), headers: {} });
        const body = sent.length === 1 ? page : [];
        return new Response(JSON.stringify(body), {
          status: sent.length === 1 ? 206 : 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }) as any;
      const rows = await adapter().findMany({
        model: 'account',
        where: [{ field: 'providerId', value: 'github' }],
      });
      expect(sent.map(r => r.url)).toEqual([
        `${BASE}/accounts?providerId=eq.github&limit=100&order=id.asc`,
        `${BASE}/accounts?providerId=eq.github&limit=100&offset=100&order=id.asc`,
      ]);
      expect(rows).toHaveLength(100);
    });

    test('a list is read as a bare array', async () => {
      global.fetch = jest.fn(
        async () =>
          new Response(
            JSON.stringify([
              {
                id: 88,
                userId: 21,
                token: SESSION_TOKEN,
                expiresAt: '2030-01-01T00:00:00.000Z',
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
      ) as any;
      const session = await adapter().findOne({
        model: 'session',
        where: [{ field: 'token', value: SESSION_TOKEN }],
      });
      expect(session).toMatchObject({ token: SESSION_TOKEN });
    });

    test('count reads the rows and counts the ones that match', async () => {
      sent = [];
      global.fetch = jest.fn(async (url: any) => {
        sent.push({ url: String(url), headers: {} });
        return new Response(
          JSON.stringify([
            { id: 21, email: 'maria.lopez@example.com', emailVerified: true },
            { id: 22, email: 'dev_ops@example.com', emailVerified: false },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as any;
      const total = await adapter().count({
        model: 'user',
        where: [{ field: 'emailVerified', value: true }],
      });
      expect(total).toBe(1);
      expect(sent.map(r => r.url)).toEqual([
        `${BASE}/users?limit=100&order=id.asc`,
      ]);
    });

    test('a date bound is sent a day wide; the rows are still matched in memory', async () => {
      sent = [];
      const now = Date.parse('2026-11-11T12:00:00.000Z');
      global.fetch = jest.fn(async (url: any) => {
        sent.push({ url: String(url), headers: {} });
        return new Response(
          JSON.stringify([
            {
              id: 'a3f1c2d4-5b6e-4f70-8a91-b2c3d4e5f601',
              userId: 21,
              token: SESSION_TOKEN,
              expiresAt: new Date(now + 3600_000).toISOString(),
            },
            {
              id: 'b4e2d3c5-6a7f-4081-9b02-c3d4e5f6a702',
              userId: 21,
              token: DIGIT_TOKEN,
              expiresAt: new Date(now - 3600_000).toISOString(),
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as any;
      const live = await adapter().findMany({
        model: 'session',
        where: [
          { field: 'userId', value: '21' },
          { field: 'expiresAt', operator: 'gt', value: new Date(now) },
        ],
      });
      expect(sent.map(r => r.url)).toEqual([
        `${BASE}/sessions?userId=eq.21&limit=100&expiresAt=gte.2026-11-10T12%3A00%3A00.000Z&order=id.asc`,
      ]);
      expect(live.map((s: any) => s.token)).toEqual([SESSION_TOKEN]);
    });
  });
});

describe('multi-row operations', () => {
  type Row = Record<string, any>;

  /**
   * A service that accepts the PostgREST syntax only, mounted on the
   * adapter's HttpClient like FakeCrudApi: 400 to a nestjsx parameter, a bare
   * array in id order, 25 rows with no limit and never more than 100.
   */
  function mountPostgrestService(adapter: Adapter, rows: Row[]): string[] {
    const requests: string[] = [];
    const fail = (statusCode: number, message: string): never => {
      throw Object.assign(new Error(message), { statusCode });
    };
    adapter.httpClient.request = jest.fn(async ({ method, url, body }: any) => {
      requests.push(`${method} ${url.slice(BASE.length)}`);
      const { pathname, searchParams } = new URL(url);
      const id = pathname.split('/')[2];
      if (id !== undefined) {
        const index = rows.findIndex(r => String(r.id) === id);
        if (index === -1) fail(404, 'not found');
        if (method === 'DELETE') return rows.splice(index, 1)[0];
        if (method === 'PATCH') {
          Object.assign(rows[index]!, JSON.parse(JSON.stringify(body)));
        }
        return { ...rows[index] };
      }
      let result = [...rows].sort((a, b) => a.id - b.id);
      for (const [key, value] of searchParams) {
        if (/^(filter|page|sort|s|join|fields|per_page|cache)$/.test(key)) {
          fail(400, `${key} is a nestjsx parameter`);
        }
        if (key === 'limit' || key === 'offset') continue;
        if (key === 'order') {
          if (value !== 'id.asc') fail(400, `Invalid order: ${value}`);
          continue;
        }
        if (!value.startsWith('eq.')) fail(400, `Unsupported ${key}=${value}`);
        result = result.filter(r => String(r[key]) === value.slice(3));
      }
      const limit = Math.min(Number(searchParams.get('limit') ?? 25), 100);
      const offset = Number(searchParams.get('offset') ?? 0);
      return result.slice(offset, offset + limit).map(r => ({ ...r }));
    });
    return requests;
  }

  /** 150 accounts: 130 GitHub then 20 Google, three per user id below 50. */
  const seed = (): Row[] =>
    Array.from({ length: 150 }, (_, index) => ({
      id: index + 1,
      userId: (index + 1) % 50,
      accountId: `acct-${index + 1}`,
      providerId: index < 130 ? 'github' : 'google',
      password: null,
    }));

  test('findMany, count, updateMany and deleteMany page through the service in its own syntax', async () => {
    const rows = seed();
    const adapter: Adapter = ApsoAdapterFactory.createAdapter({
      baseUrl: BASE,
      apiKey: KEY,
    });
    const requests = mountPostgrestService(adapter, rows);
    const all: string[] = [];
    const next = () => all.push(...requests.splice(0));
    const lists = () => requests.filter(r => r.startsWith('GET /accounts?'));
    const writes = () => requests.filter(r => !r.startsWith('GET ')).sort();

    const github = await adapter.findMany({
      model: 'account',
      where: [{ field: 'providerId', value: 'github' }],
    });
    expect(github).toHaveLength(130);
    expect(lists()).toEqual([
      'GET /accounts?providerId=eq.github&limit=100&order=id.asc',
      'GET /accounts?providerId=eq.github&limit=100&offset=100&order=id.asc',
    ]);

    next();
    expect(
      await adapter.count({
        model: 'account',
        where: [{ field: 'providerId', value: 'google' }],
      })
    ).toBe(20);
    expect(lists()).toEqual([
      'GET /accounts?providerId=eq.google&limit=100&order=id.asc',
    ]);

    next();
    expect(
      await adapter.updateMany({
        model: 'account',
        where: [
          { field: 'userId', value: '8' },
          { field: 'providerId', value: 'github' },
        ],
        update: { scope: 'read:user' },
      })
    ).toBe(3);
    expect(lists()).toEqual([
      'GET /accounts?userId=eq.8&providerId=eq.github&limit=100&order=id.asc',
    ]);
    expect(writes()).toEqual([
      'PATCH /accounts/108',
      'PATCH /accounts/58',
      'PATCH /accounts/8',
    ]);
    expect(rows.filter(r => r.scope === 'read:user').map(r => r.id)).toEqual([
      8, 58, 108,
    ]);

    next();
    expect(
      await adapter.deleteMany({
        model: 'account',
        where: [{ field: 'userId', value: '7' }],
      })
    ).toBe(3);
    expect(lists()).toEqual([
      'GET /accounts?userId=eq.7&limit=100&order=id.asc',
    ]);
    expect(writes()).toEqual([
      'DELETE /accounts/107',
      'DELETE /accounts/57',
      'DELETE /accounts/7',
    ]);
    expect(rows).toHaveLength(147);
    expect(rows.some(r => r.userId === 7)).toBe(false);

    next();
    expect(all.length).toBeGreaterThanOrEqual(11);
    for (const request of all) {
      expect(request).not.toMatch(/[?&](filter|page|sort)=/);
    }
  });
});

describe('listUrl', () => {
  const config = { baseUrl: BASE };

  test.each([
    // value, sent as
    ['google', 'providerId=eq.google'],
    ['21', 'providerId=eq.21'],
    ['a,b(c).d', 'providerId=eq.a%2Cb(c).d'],
    ['not.eq.x', 'providerId=eq.not.eq.x'],
    // The service would read these back as a number, a boolean or null.
    [GOOGLE_SUB, `and=(providerId.eq.%22${GOOGLE_SUB}%22)`],
    ['0042', 'and=(providerId.eq.%220042%22)'],
    ['1e5', 'and=(providerId.eq.%221e5%22)'],
    ['null', 'and=(providerId.eq.%22null%22)'],
    ['TRUE', 'and=(providerId.eq.%22TRUE%22)'],
    [' padded ', 'and=(providerId.eq.%22%20padded%20%22)'],
  ])('equality on %p', (value, expected) => {
    expect(
      listUrl(config, 'accounts', {
        filters: [{ field: 'providerId', op: 'eq', value }],
      })
    ).toBe(`${BASE}/accounts?${expected}`);
  });

  test('two values that need quoting share one group', () => {
    expect(
      listUrl(config, 'accounts', {
        filters: [
          { field: 'accountId', op: 'eq', value: GOOGLE_SUB },
          { field: 'providerId', op: 'eq', value: 'google' },
          { field: 'scope', op: 'eq', value: '007' },
        ],
        limit: 1,
      })
    ).toBe(
      `${BASE}/accounts?providerId=eq.google&and=(accountId.eq.%22${GOOGLE_SUB}%22%2Cscope.eq.%22007%22)&limit=1`
    );
  });

  test('ilike escapes its wildcards', () => {
    expect(
      listUrl(config, 'users', {
        filters: [
          { field: 'email', op: 'ilike', value: '50%_off\\x@example.com' },
        ],
      })
    ).toBe(`${BASE}/users?email=ilike.50%5C%25%5C_off%5C%5Cx%40example.com`);
  });

  test('a page after the first is an offset; the first page sends none', () => {
    expect(
      listUrl(config, 'accounts', { filters: [], limit: 100, page: 3 })
    ).toBe(`${BASE}/accounts?limit=100&offset=200`);
    expect(
      listUrl(config, 'accounts', { filters: [], limit: 100, page: 1 })
    ).toBe(`${BASE}/accounts?limit=100`);
  });

  test('scanUrl: id, userId and the largest page', () => {
    const where = {
      id: '21',
      userId: 7,
      email: 'a@b.c',
      expiresAt: new Date(),
    };
    expect(scanUrl(config, 'sessions', where)).toBe(
      `${BASE}/sessions?id=eq.21&userId=eq.7&limit=100`
    );
    expect(scanUrl(config, 'sessions')).toBe(`${BASE}/sessions?limit=100`);
  });

  describe('candidatesUrl: one page of the rows the where matcher reads', () => {
    const narrowing = [
      'userId||$eq||21',
      'providerId||$in||google,git(hub)',
      'expiresAt||$lte||2026-11-12T12:00:00.000Z',
    ];

    test('equality, in, date bounds, offset and order by id', () => {
      expect(candidatesUrl(config, 'sessions', narrowing, 100, 2)).toBe(
        `${BASE}/sessions?userId=eq.21&limit=100&offset=100&providerId=in.(google%2Cgit(hub))&expiresAt=lte.2026-11-12T12%3A00%3A00.000Z&order=id.asc`
      );
      expect(candidatesUrl(config, 'users', [], 100, 1)).toBe(
        `${BASE}/users?limit=100&order=id.asc`
      );
    });

    test('an id the service would read as another number is quoted', () => {
      expect(candidatesUrl(config, 'users', ['id||$eq||0042'], 100, 1)).toBe(
        `${BASE}/users?and=(id.eq.%220042%22)&limit=100&order=id.asc`
      );
    });

    test('an in list holding a double quote is not sent', () => {
      expect(
        candidatesUrl(
          config,
          'accounts',
          ['providerId||$in||google,my"idp', 'userId||$eq||21'],
          100,
          1
        )
      ).toBe(`${BASE}/accounts?userId=eq.21&limit=100&order=id.asc`);
    });

    test('the internal || form is never sent', () => {
      expect(candidatesUrl(config, 'sessions', narrowing, 100, 1)).not.toMatch(
        /\|\||%7C%7C/
      );
    });
  });
});

describe('guardQuery: the condition sent with a PATCH by id', () => {
  const config = { baseUrl: BASE };
  const where = (
    field: string,
    value: unknown,
    operator = 'eq',
    connector = 'AND'
  ) => normalizeWhere([{ field, value, operator, connector }]);

  test('refresh token rotation: revoked is still null', () => {
    expect(guardQuery(config, where('revoked', null))).toBe('revoked=is.null');
  });

  test('a number, a boolean and a plain string are equalities', () => {
    const conditions = [
      ...where('count', 2),
      ...where('disabled', false),
      ...where('clientId', 'hQ7mXw2Lr9TnB5vYc8ZsJ4aGfP6dKe3u'),
    ];
    expect(guardQuery(config, conditions)).toBe(
      'count=eq.2&disabled=eq.false&clientId=eq.hQ7mXw2Lr9TnB5vYc8ZsJ4aGfP6dKe3u'
    );
  });

  test('a string the service would read as a number is quoted', () => {
    expect(guardQuery(config, where('accountId', GOOGLE_SUB))).toBe(
      `and=(accountId.eq.%22${GOOGLE_SUB}%22)`
    );
  });

  test('a string with a comma is sent encoded', () => {
    expect(guardQuery(config, where('jwks', '{"keys":[1,2]}'))).toBe(
      `jwks=eq.${encodeURIComponent('{"keys":[1,2]}')}`
    );
  });

  test('no conditions is an empty query: the id alone decides', () => {
    expect(guardQuery(config, [])).toBe('');
  });

  test.each([
    ['a comparison other than equality', where('count', 5, 'lt')],
    ['a condition joined with OR', where('revoked', null, 'eq', 'OR')],
    ['a date', where('lockedUntil', new Date(0))],
    ['an empty string', where('jwks', '')],
  ])('%s cannot be sent', (_name, conditions) => {
    expect(guardQuery(config, conditions)).toBeUndefined();
  });
});
