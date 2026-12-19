@issue-85
Feature: status-checks workflow loads as valid YAML
  As a maintainer of the Better Auth adapter
  I want .github/workflows/status-checks.yml to parse as YAML
  So that the status-checks workflow loads and Dependabot can update GitHub Actions versions

  @e2e @smoke @positive
  Scenario: [85.1] status-checks.yml parses as YAML
    When I run `ruby -ryaml -e "YAML.safe_load(File.read('.github/workflows/status-checks.yml'))"`
    Then the command exits with status 0
    And the parsed job "mark-as-failing" step "Add failing label" has a "with.script" string containing "Some required status checks are failing."

  @e2e @critical @positive
  Scenario: [85.2] Every workflow file under .github/workflows parses
    When I parse each "*.yml" and "*.yaml" file in ".github/workflows" with Ruby YAML.safe_load
    Then the list of parsed files includes "status-checks.yml"
    And every file parses without a Psych::SyntaxError

  @e2e @regression @edge-case
  Scenario: [85.3] The failing-checks PR comment body is unchanged text with no leading indentation
    Given the "with.script" string of step "Add failing label" in job "mark-as-failing"
    When I run that script as an async function with stubbed "github.rest.issues" methods, context.repo owner "apsoai" and repo "better-auth", context.payload.pull_request.number 7, context.payload.repository.html_url "https://github.com/apsoai/better-auth" and context.runId 123
    Then "github.rest.issues.createComment" is called once with issue_number 7
    And its body equals "❌ **Checks Failed**\n\nSome required status checks are failing. Please review the failed checks and fix any issues before this PR can be merged.\n\n**Failed Workflow:** [View Details](https://github.com/apsoai/better-auth/actions/runs/123)\n\nThis PR will automatically be updated when the issues are resolved."

  @e2e @critical @negative
  Scenario: [85.4] Merging the fix does not publish a new npm version
    Given Matt's approved 2026-11-19 exception permits "ci:" for issue 85 under "CONTRIBUTING-commits"
    And the commits on the fix branch that are not on a freshly fetched "origin/dev", and the PR title
    When I read each commit header with "git log --format=%s", each full message with "git log --format=%B", the PR title and the PR body
    Then each commit header and the PR title match "^ci(\([^)]+\))?: " with no "!" before the colon
    And no commit message and not the PR body contains "BREAKING CHANGE", "BREAKING CHANGES" or "BREAKING-CHANGE"
    And "package.json", "package-lock.json" and every file under "src/" are unchanged against "origin/dev"

  @e2e @regression @negative
  Scenario: [85.5] The parse check reports a script line at column 1
    Given a temp file in os.tmpdir() with the lines "steps:", "  - with:", "      script: |", "        const a = `x", "plain text with no colon`"
    When I parse that file with the same Ruby YAML.safe_load helper as [85.1]
    Then the helper reports a Psych::SyntaxError
    And the test deletes the temp file in a finally block
