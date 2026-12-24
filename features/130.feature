@issue-130
Feature: The adapter sends PostgREST list queries only
  As a developer who uses @apso/better-auth-adapter
  I want each list request in the PostgREST syntax with the X-Crud-Dialect header
  So that one adapter works with the platform server and with a generated service

  Background:
    Given an adapter made by "ApsoAdapterFactory.createAdapter" with baseUrl "https://api.staging.example.invalid" and no "queryDialect" option
    And global fetch records each request URL and its headers

  @api @smoke @positive
  Scenario: [130.1] Find a user by email with a PostgREST filter and no queryDialect option
    Given the service answers "[]" to each list request
    When I call findOne with model "user" and email "Maria.Lopez+Billing@Example.COM"
    Then the only request URL is "https://api.staging.example.invalid/users?email=ilike.maria.lopez%2Bbilling%40example.com&limit=1"
    And the request header "x-crud-dialect" is "postgrest"

  @api @critical @positive
  Scenario: [130.2] Find a verification token by identifier with a PostgREST filter
    Given the service answers "[]" to each list request
    When I call findOne with model "verification" and identifier "Maria.Lopez+Billing@Example.COM"
    Then the only request URL is "https://api.staging.example.invalid/verifications?identifier=eq.maria.lopez%2Bbilling%40example.com&limit=1"
    And the request URL has no "||" separator

  @api @critical @positive
  Scenario: [130.3] Send X-Crud-Dialect postgrest on a list request with no filter
    Given the service answers "[]" to each list request
    When I call findMany with model "verification" and identifier "reset-password:a(1),b.2 &=?#+/%"
    Then the only request URL is "https://api.staging.example.invalid/verifications?limit=100&order=id.asc"
    And the request header "x-crud-dialect" is "postgrest"

  @api @critical @negative
  Scenario: [130.4] Reject a config that sets queryDialect to nestjsx
    When I call "ApsoAdapterFactory.createAdapter" with queryDialect "nestjsx"
    Then the call throws a validation error
    And the error lists the field "queryDialect"
    And the error message says "queryDialect was removed"

  @api @critical @negative
  Scenario: [130.7] Reject a config that sets queryDialect to postgrest
    When I call "ApsoAdapterFactory.createAdapter" with queryDialect "postgrest"
    Then the call throws a validation error
    And the error lists the field "queryDialect"

  @api @regression @edge-case
  Scenario: [130.5] Quote the value +15551234567 so that the server reads it as text
    Given the service answers "[]" to each list request
    When I call findOne with model "verification" and identifier "+15551234567"
    Then the only request URL is "https://api.staging.example.invalid/verifications?and=(identifier.eq.%22%2B15551234567%22)&limit=1"

  @api @regression @negative
  Scenario: [130.8] Send no nestjsx query parameter on any lookup
    Given the service answers "[]" to each list request
    When I run each lookup in the QueryDialect.test.ts CASES table
    Then no request URL has the query parameter "filter", "page" or "sort"

  @api @critical @security
  Scenario: [130.6] Return no session for a token that matches no row
    Given the service answers each list request with one session row whose token is "Zp3kQ9vXw2Lr7TnB5mYc8HsJ4aGfP6dQ"
    When I call findOne with model "session" and token "Xr8mQ2vLw9Kt4TnB5mYc8HsJ4aGfP6dZ"
    Then findOne returns null

  @api @critical @positive
  Scenario: [130.9] Return the session whose token matches the requested token
    Given the service answers each list request with one session row whose token is "Zp3kQ9vXw2Lr7TnB5mYc8HsJ4aGfP6dQ"
    When I call findOne with model "session" and token "Zp3kQ9vXw2Lr7TnB5mYc8HsJ4aGfP6dQ"
    Then findOne returns a session with token "Zp3kQ9vXw2Lr7TnB5mYc8HsJ4aGfP6dQ"
