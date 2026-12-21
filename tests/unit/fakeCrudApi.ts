/**
 * In-memory stand-in for an Apso CRUD REST API that reads the PostgREST query
 * syntax, mounted on the adapter's HttpClient.request so tests can assert on
 * the exact requests the adapter sends. It mirrors the parts of the real API
 * that matter for the adapter:
 *
 *  - `field=eq.v`, `ilike.`, `in.(a,b)`, `lt.`, `lte.`, `gt.`, `gte.`,
 *    `is.null` and `and=(field.eq."quoted",...)`, AND-ed together;
 *  - `limit` (a default page of 5 rows, never more than 100), `offset` and
 *    `order=field.asc|desc`;
 *  - the same conditions next to an id: a GET, PATCH or DELETE by id answers
 *    404 when the row does not meet them;
 *  - the query-string coercion of unquoted scalars (a digit string becomes a
 *    number) and a bare JSON array as the answer to a list;
 *  - 400 to a nestjsx parameter (`filter`, `page`, `sort`, ...).
 */

export interface RecordedRequest {
  method: string;
  url: string;
  body?: unknown;
}

type Row = Record<string, any>;

interface Condition {
  field: string;
  op: string;
  value: unknown;
}

const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 100;
const NESTJSX_PARAMS = /^(filter|or|page|sort|s|join|fields|per_page|cache)$/;

function fail(statusCode: number, message: string): never {
  throw Object.assign(new Error(message), { statusCode });
}

/** The real API coerces unquoted query-string scalars: null, boolean, number. */
function coerce(raw: string): unknown {
  const value = raw.trim();
  if (value === 'null' || value === '') return null;
  if (value.toLowerCase() === 'true') return true;
  if (value.toLowerCase() === 'false') return false;
  const n = Number(value);
  if (!isNaN(n)) return n;
  return value;
}

/** A double-quoted value is a string, unchanged; anything else is coerced. */
function scalar(raw: string): unknown {
  if (raw.length >= 2 && raw.startsWith('"') && raw.endsWith('"')) {
    return raw.slice(1, -1).replace(/\\(.)/g, '$1');
  }
  return coerce(raw);
}

/** Split on the commas that are not inside double quotes. */
function splitTopLevel(text: string): string[] {
  const items: string[] = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === '\\' && quoted) {
      current += ch + (text[i + 1] ?? '');
      i++;
    } else if (ch === '"') {
      quoted = !quoted;
      current += ch;
    } else if (ch === ',' && !quoted) {
      items.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  items.push(current);
  return items;
}

function condition(field: string, opAndValue: string): Condition {
  const dot = opAndValue.indexOf('.');
  if (dot === -1) fail(400, `Invalid filter ${field}=${opAndValue}`);
  const op = opAndValue.slice(0, dot);
  const raw = opAndValue.slice(dot + 1);
  switch (op) {
    case 'in':
      if (!raw.startsWith('(') || !raw.endsWith(')')) {
        fail(400, `Invalid in list ${raw}`);
      }
      return { field, op, value: splitTopLevel(raw.slice(1, -1)).map(scalar) };
    case 'is':
      if (raw !== 'null') fail(400, `Unsupported is.${raw}`);
      return { field, op, value: null };
    case 'ilike':
      return { field, op, value: raw };
    case 'eq':
    case 'lt':
    case 'lte':
    case 'gt':
    case 'gte':
      return { field, op, value: scalar(raw) };
    default:
      return fail(400, `Invalid comparison operator ${op}`);
  }
}

/** The AND-ed conditions of a query string. */
function conditions(params: URLSearchParams): Condition[] {
  const result: Condition[] = [];
  for (const [key, value] of params) {
    if (NESTJSX_PARAMS.test(key)) fail(400, `${key} is a nestjsx parameter`);
    if (key === 'limit' || key === 'offset' || key === 'order') continue;
    if (key === 'and') {
      if (!value.startsWith('(') || !value.endsWith(')')) {
        fail(400, `Invalid and group ${value}`);
      }
      for (const item of splitTopLevel(value.slice(1, -1))) {
        const dot = item.indexOf('.');
        result.push(condition(item.slice(0, dot), item.slice(dot + 1)));
      }
      continue;
    }
    result.push(condition(key, value));
  }
  return result;
}

/** ilike pattern: `%` and `*` are any run, `_` any one character. */
function ilike(actual: unknown, pattern: string): boolean {
  let regex = '';
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i]!;
    if (ch === '\\') {
      regex += (pattern[++i] ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    } else if (ch === '%' || ch === '*') {
      regex += '.*';
    } else if (ch === '_') {
      regex += '.';
    } else {
      regex += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(`^${regex}$`, 'is').test(String(actual ?? ''));
}

function equal(actual: any, expected: any): boolean {
  // A text column compared with a coerced number matches only when the
  // number round-trips to the same text (a 21-digit id does not).
  return typeof actual === 'string' && typeof expected === 'number'
    ? actual === String(expected)
    : actual === expected;
}

function meets(row: Row, { field, op, value }: Condition): boolean {
  const actual = row[field];
  switch (op) {
    case 'eq':
      return equal(actual, value);
    case 'ilike':
      return ilike(actual, value as string);
    case 'in':
      return (value as unknown[]).some(v => equal(actual, v));
    case 'is':
      return actual === null || actual === undefined;
    case 'lt':
      return actual < (value as any);
    case 'lte':
      return actual <= (value as any);
    case 'gt':
      return actual > (value as any);
    case 'gte':
      return actual >= (value as any);
    default:
      return fail(400, `Invalid comparison operator ${op}`);
  }
}

export class FakeCrudApi {
  readonly requests: RecordedRequest[] = [];
  readonly tables: Record<string, Row[]>;

  constructor(
    private readonly baseUrl: string,
    tables: Record<string, Row[]>
  ) {
    this.tables = tables;
  }

  /** Requests that changed data, in the order sent. */
  get writes(): RecordedRequest[] {
    return this.requests.filter(r => r.method !== 'GET');
  }

  writesTo(table: string): string[] {
    return this.writes
      .filter(r => r.url.startsWith(`${this.baseUrl}/${table}/`))
      .map(r => `${r.method} ${r.url.slice(this.baseUrl.length)}`)
      .sort();
  }

  mount(adapter: any): void {
    adapter.httpClient.request = jest.fn(async (config: any) =>
      this.handle(config.method, config.url, config.body)
    );
  }

  private handle(method: string, url: string, body?: unknown): unknown {
    this.requests.push({ method, url, ...(body !== undefined && { body }) });
    const parsed = new URL(url);
    const [, table, id] = parsed.pathname.split('/');
    const rows = this.tables[(table ?? '').toLowerCase()];
    if (!rows) fail(404, `HTTP 404: Cannot ${method} ${url}`);
    const where = conditions(parsed.searchParams);

    if (id !== undefined) {
      const index = rows.findIndex(r => String(r.id) === id);
      // A condition next to the id is a condition on the row, as on the real
      // API: 404 when the row does not meet it.
      if (index === -1 || !where.every(c => meets(rows[index]!, c))) {
        fail(404, `HTTP 404: ${table} not found`);
      }
      if (method === 'GET') return { ...rows[index] };
      if (method === 'PATCH') {
        // JSON round trip, as over the wire (Dates become ISO strings).
        Object.assign(rows[index]!, JSON.parse(JSON.stringify(body)));
        return { ...rows[index] };
      }
      if (method === 'DELETE') return rows.splice(index, 1)[0];
    }

    if (method === 'GET') {
      const result = rows.filter(r => where.every(c => meets(r, c)));
      const order = parsed.searchParams.get('order');
      if (order) {
        const [field, direction] = order.split('.');
        result.sort(
          (a, b) =>
            (a[field!] < b[field!] ? -1 : a[field!] > b[field!] ? 1 : 0) *
            (direction === 'desc' ? -1 : 1)
        );
      }
      const limit = Math.min(
        Number(parsed.searchParams.get('limit')) || DEFAULT_LIMIT,
        MAX_LIMIT
      );
      const offset = Number(parsed.searchParams.get('offset')) || 0;
      return result.slice(offset, offset + limit).map(r => ({ ...r }));
    }

    throw new Error(`FakeCrudApi: unsupported ${method} ${url}`);
  }
}
