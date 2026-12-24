/**
 * Lookups that each send one list request, with the PostgREST URL the
 * adapter sends for each. QueryDialect.test.ts and PostgrestOnly.test.ts
 * both run this table.
 *
 * Fixtures are shaped like production values: a 21-digit Google account id,
 * an email with a plus sign and mixed case, identifiers holding commas,
 * parentheses, dots and characters that need URL encoding.
 */

export const KEY = 'q7Lk0V+3mXw9Zr/1TtYcB2nE8uHsJ4aGfP6dQxWvS5o=';
export const BASE = 'https://api.staging.example.invalid';
export const GOOGLE_SUB = '100133098180415113425'; // 21 digits
export const SESSION_TOKEN = 'Zp3kQ9vXw2Lr7TnB5mYc8HsJ4aGfP6dQ';
export const DIGIT_TOKEN = '00123456789012345678'; // valid token, all digits
export const OAUTH_STATE = 'reset-password:a(1),b.2 &=?#+/%';
export const PHONE = '+15551234567';

export type Adapter = any;
export interface Case {
  name: string;
  run: (adapter: Adapter) => Promise<unknown>;
  /** The one list request URL the lookup sends. */
  url: string;
}

export const CASES: Case[] = [
  {
    name: 'user by email with a plus sign and mixed case',
    run: a =>
      a.findOne({
        model: 'user',
        where: [{ field: 'email', value: 'Maria.Lopez+Billing@Example.COM' }],
      }),
    url: `${BASE}/users?email=ilike.maria.lopez%2Bbilling%40example.com&limit=1`,
  },
  {
    name: 'user by email with an underscore, a wildcard in ilike',
    run: a =>
      a.findOne({
        model: 'user',
        where: [{ field: 'email', value: 'dev_ops@example.com' }],
      }),
    url: `${BASE}/users?email=ilike.dev%5C_ops%40example.com&limit=1`,
  },
  {
    name: 'Google account by a 21-digit account id (matched in memory)',
    run: a =>
      a.findOne({
        model: 'account',
        where: [
          { field: 'accountId', value: GOOGLE_SUB },
          { field: 'providerId', value: 'google' },
        ],
      }),
    url: `${BASE}/accounts?providerId=eq.google&limit=100`,
  },
  {
    name: 'accounts of a user',
    run: a =>
      a.findMany({
        model: 'account',
        where: [{ field: 'userId', value: '21' }],
      }),
    url: `${BASE}/accounts?userId=eq.21&limit=100&order=id.asc`,
  },
  {
    name: 'accounts of a user for one provider',
    run: a =>
      a.findMany({
        model: 'account',
        where: [
          { field: 'userId', value: '21' },
          { field: 'providerId', value: 'credential' },
        ],
      }),
    url: `${BASE}/accounts?userId=eq.21&providerId=eq.credential&limit=100&order=id.asc`,
  },
  {
    name: 'one account by user id',
    run: a =>
      a.findOne({
        model: 'account',
        where: [{ field: 'userId', value: '21' }],
      }),
    url: `${BASE}/accounts?userId=eq.21&limit=100&order=id.asc`,
  },
  {
    name: 'session by token',
    run: a =>
      a.findOne({
        model: 'session',
        where: [{ field: 'token', value: SESSION_TOKEN }],
      }),
    url: `${BASE}/sessions?token=eq.${SESSION_TOKEN}&limit=1`,
  },
  {
    name: 'session by a token made of digits, which must stay a string',
    run: a =>
      a.findOne({
        model: 'session',
        where: [{ field: 'token', value: DIGIT_TOKEN }],
      }),
    url: `${BASE}/sessions?and=(token.eq.%22${DIGIT_TOKEN}%22)&limit=1`,
  },
  {
    // A value with a comma is not sent as a filter: rows are matched in memory.
    name: 'verifications by an identifier with commas, parentheses, dots and reserved URL characters',
    run: a =>
      a.findMany({
        model: 'verification',
        where: [{ field: 'identifier', value: OAUTH_STATE }],
      }),
    url: `${BASE}/verifications?limit=100&order=id.asc`,
  },
  {
    // The service would read this value back as a number, so it is not sent.
    name: 'verifications by a phone number, which must keep its plus sign',
    run: a =>
      a.findMany({
        model: 'verification',
        where: [{ field: 'identifier', value: PHONE }],
        limit: 1,
      }),
    url: `${BASE}/verifications?limit=100&order=id.asc`,
  },
  {
    name: 'one verification by an email identifier with mixed case',
    run: a =>
      a.findOne({
        model: 'verification',
        where: [
          { field: 'identifier', value: 'Maria.Lopez+Billing@Example.COM' },
        ],
      }),
    url: `${BASE}/verifications?identifier=eq.maria.lopez%2Bbilling%40example.com&limit=1`,
  },
  {
    name: 'one verification by token',
    run: a =>
      a.findOne({
        model: 'verification',
        where: [{ field: 'token', value: 'aB3_x-9.Zq7' }],
      }),
    url: `${BASE}/verifications?identifier=eq.aB3_x-9.Zq7&limit=1`,
  },
  {
    name: 'user by id (rows filtered in memory)',
    run: a =>
      a.findOne({ model: 'user', where: [{ field: 'id', value: '21' }] }),
    url: `${BASE}/users?id=eq.21&limit=100`,
  },
  {
    name: 'sessions of a user',
    run: a =>
      a.findMany({
        model: 'session',
        where: [{ field: 'userId', value: '21' }],
      }),
    url: `${BASE}/sessions?userId=eq.21&limit=100&order=id.asc`,
  },
];
