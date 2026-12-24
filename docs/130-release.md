# PR body for issue 130

The adapter sends PostgREST queries and the `X-Crud-Dialect: postgrest` header on each request. Config validation rejects the removed `queryDialect` key before the cache lookup.

Session lookups require an exact match on the response row's `token` field. Both bare arrays and `{ data: [] }` pages remain supported.

Validation: `npm run test:unit` passes with 474 tests. `npm run lint`, `npm run typecheck`, and `npm run build` pass.

The staging integration test was not run because `STAGING_API_URL` and `STAGING_ADAPTER_KEY` are absent.

Use the following footer in the squash commit. Preserve the footer in a commit that reaches `main` when the release moves from `dev`.

BREAKING CHANGE: the queryDialect option is removed; the adapter sends PostgREST queries and X-Crud-Dialect: postgrest only.
