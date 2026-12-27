@issue-120
Feature: Session expiry dates in the sign-out tests
  As a maintainer of the Apso adapter
  I want the unit tests to use expiry dates relative to the run date
  So that npm run test:unit passes on any day

  @api @smoke @positive
  Scenario: [120.1] Refresh a session found by token when the run date is after 2026-12-01
    Given the sessions table holds session 4812 with token "Zp3kQ9vXw2Lr7TnB5mYc8HsJ4aGfP6dQ"
    And the run date is after "2026-12-01T00:00:00.000Z"
    When I find the session by token "Zp3kQ9vXw2Lr7TnB5mYc8HsJ4aGfP6dQ"
    And I update the session by the id that the find returned, with an expiresAt 7 days after the run date
    Then the adapter sends 1 write to "sessions"
    And the write path ends with "/sessions/4812"
    And the serialized write body contains the updated expiresAt as an ISO-8601 timestamp
    And the stored row 4812 has the expiresAt that the update sent

  @api @critical @negative
  Scenario: [120.2] Refuse a session update whose expiresAt is in the past
    Given the sessions table holds session 4812 with token "Zp3kQ9vXw2Lr7TnB5mYc8HsJ4aGfP6dQ"
    When I update session 4812 with an expiresAt 1 day before the run date
    Then the update fails with an AdapterError whose message is "Session update validation failed"
    And the adapter sends 0 writes to "sessions"

  @api @regression @edge-case
  Scenario: [120.3] Refresh a session found by token when the clock is far in the future
    Given the system clock is set to "2030-06-01T00:00:00.000Z"
    And the sessions table holds session 4812 with token "Zp3kQ9vXw2Lr7TnB5mYc8HsJ4aGfP6dQ"
    When I find the session by token "Zp3kQ9vXw2Lr7TnB5mYc8HsJ4aGfP6dQ"
    And I update the session by the id that the find returned, with an expiresAt 7 days after the clock
    Then the adapter sends 1 write to "sessions"
    And the write path ends with "/sessions/4812"
    And the serialized write body contains "2030-06-08T00:00:00.000Z" as an ISO-8601 timestamp
    And the real system clock is restored after the test completes

  @api @regression @positive
  Scenario: [120.4] Pass the full unit suite across two consecutive runs
    When I run "npm run test:unit" twice in succession
    Then both runs exit with code 0
