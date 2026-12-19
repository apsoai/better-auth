import { spawnSync } from 'child_process';
import { readdirSync, unlinkSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

// Parses workflows with Ruby's Psych, the same parser Dependabot's updater uses,
// so this adds no YAML dependency to the package.
const WORKFLOWS = join(__dirname, '../../../.github/workflows');
// The encoding argument keeps the parse working under LANG=C, because the
// workflow files contain emoji.
const RUBY_PARSE =
  'puts JSON.dump(YAML.safe_load(File.read(ARGV[0], encoding: "UTF-8")))';

function parseYamlFile(path: string) {
  const result = spawnSync(
    'ruby',
    ['-ryaml', '-rjson', '-e', RUBY_PARSE, path],
    { encoding: 'utf8' }
  );
  if (result.error) {
    throw new Error(
      `ruby is required to parse workflow files: ${result.error.message}`
    );
  }
  return result;
}

function parseWorkflow(file: string) {
  return parseYamlFile(join(WORKFLOWS, file));
}

function failingLabelScript(): string {
  const result = parseWorkflow('status-checks.yml');
  if (result.status !== 0) throw new Error(result.stderr);
  const workflow = JSON.parse(result.stdout);
  const step = workflow.jobs['mark-as-failing'].steps.find(
    (s: { name?: string }) => s.name === 'Add failing label'
  );
  return step.with.script;
}

describe('status-checks workflow (issue #85)', () => {
  it('[85.1] status-checks.yml parses as YAML', () => {
    const result = parseWorkflow('status-checks.yml');
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(failingLabelScript()).toContain(
      'Some required status checks are failing.'
    );
  });

  it('[85.2] every workflow file under .github/workflows parses', () => {
    const files = readdirSync(WORKFLOWS).filter(f => /\.ya?ml$/.test(f));
    expect(files).toContain('status-checks.yml');
    const failures = files
      .map(f => ({ f, r: parseWorkflow(f) }))
      .filter(({ r }) => r.status !== 0)
      .map(({ f, r }) => `${f}: ${r.stderr}`);
    expect(failures).toEqual([]);
  });

  it('[85.3] the failing-checks PR comment body is unchanged text with no leading indentation', async () => {
    const createComment = jest.fn().mockResolvedValue({});
    const github = {
      rest: {
        issues: {
          addLabels: jest.fn().mockResolvedValue({}),
          removeLabel: jest.fn().mockResolvedValue({}),
          createComment,
        },
      },
    };
    const context = {
      repo: { owner: 'apsoai', repo: 'better-auth' },
      payload: {
        pull_request: { number: 7 },
        repository: { html_url: 'https://github.com/apsoai/better-auth' },
      },
      runId: 123,
    };
    const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
    await new AsyncFunction('github', 'context', failingLabelScript())(
      github,
      context
    );

    expect(createComment).toHaveBeenCalledTimes(1);
    const arg = createComment.mock.calls[0][0];
    expect(arg.issue_number).toBe(7);
    expect(arg.body).toBe(
      '❌ **Checks Failed**\n\n' +
        'Some required status checks are failing. Please review the failed checks and fix any issues before this PR can be merged.\n\n' +
        '**Failed Workflow:** [View Details](https://github.com/apsoai/better-auth/actions/runs/123)\n\n' +
        'This PR will automatically be updated when the issues are resolved.'
    );
  });

  it('[85.5] the parse check reports a script line at column 1', () => {
    const path = join(
      tmpdir(),
      `status-checks-85-5-${process.pid}-${Date.now()}.yml`
    );
    try {
      writeFileSync(
        path,
        [
          'steps:',
          '  - with:',
          '      script: |',
          '        const a = `x',
          'plain text with no colon`',
          '',
        ].join('\n'),
        'utf8'
      );
      const result = parseYamlFile(path);
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain('Psych::SyntaxError');
    } finally {
      unlinkSync(path);
    }
  });
});
