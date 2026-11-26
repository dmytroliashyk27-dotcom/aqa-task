#!/usr/bin/env node
// text2pw: plain-text test case -> runnable Playwright test.
//
//   node bonus/text2pw.mjs "bonus/Test Cases/01-sort-price-high-to-low.txt" [--attempts 2] [--force]
//
// 1. Reads the test case (steps + expected result).
// 2. Sends it to Claude Code in headless mode (`claude -p`) with CLAUDE.md, the Page Objects,
//    the UI fixture and test data, so the model reuses them instead of inventing selectors.
// 3. Saves the answer to bonus/Automated/<case>.spec.ts.
// 4. Runs typecheck and the test (project "bonus").
// 5. If it fails, sends the error back to the model (up to --attempts in total).
//    The model is told never to change the expected result to match the app.
// 6. Writes a log of every attempt to test-results/text2pw/<case>.md.
//
// The model CLI is configurable: TEXT2PW_CMD (default "claude") must read the prompt on stdin
// and print the answer on stdout. TEXT2PW_MODEL is passed as --model.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const casePath = args.find((a) => !a.startsWith('--') && !/^\d+$/.test(a));
const attemptsIdx = args.indexOf('--attempts');
const MAX_ATTEMPTS = attemptsIdx >= 0 ? Number(args[attemptsIdx + 1]) : 2;
const FORCE = args.includes('--force');
const MODEL_CMD = process.env.TEXT2PW_CMD ?? 'claude';
const MODEL = process.env.TEXT2PW_MODEL;
const SHELL = process.platform === 'win32'; // npx / claude are .cmd files on Windows

if (!casePath) {
  console.error('Usage: node bonus/text2pw.mjs <case.txt> [--attempts N] [--force]');
  process.exit(2);
}

const name = basename(casePath).replace(/\.[^.]+$/, '');
const specRel = `bonus/Automated/${name}.spec.ts`;
const specPath = join(ROOT, specRel);
const logPath = join(ROOT, 'test-results', 'text2pw', `${name}.md`);

if (existsSync(specPath) && !FORCE) {
  console.error(`${specRel} already exists (it may contain manual edits). Use --force to overwrite.`);
  process.exit(2);
}
mkdirSync(dirname(logPath), { recursive: true });

const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const CONTEXT_FILES = [
  'CLAUDE.md',
  'src/fixtures/ui.fixture.ts',
  'src/data/ui.data.ts',
  ...readdirSync(join(ROOT, 'src/pages')).map((f) => `src/pages/${f}`),
];
const testCase = readFileSync(casePath, 'utf8').trim();

function basePrompt() {
  const context = CONTEXT_FILES.map((f) => `--- FILE: ${f} ---\n${read(f)}`).join('\n\n');
  return `You convert a manual test case into ONE Playwright + TypeScript test file for saucedemo.com.

Repository context (follow CLAUDE.md strictly, reuse these Page Objects, fixtures and data):

${context}

Requirements for your output:
- The file will be saved as ${specRel}.
- Import with: import { test } from '@fixtures/ui.fixture'; and data from '@data/ui.data'. No relative imports.
- Use the fixtures (loggedIn, loginPage, inventoryPage, productPage, cartPage, checkoutPage) and Page Object methods.
- Assert only through Page Object expect* methods. If none fits, import expect from '@playwright/test',
  use it directly and add "// TODO: move to Page Object" on that line.
- Do not touch \`page\` directly and do not invent data-test ids.
- One test.describe with the case title, one test. Assert every expected result exactly.
- Do not add test.fail, test.skip or retries. If the expected result is wrong for the app, the test must fail.
- Answer with exactly one fenced \`\`\`ts code block and nothing else.

Test case:
"""
${testCase}
"""`;
}

// Absolute paths in tool output are made repo-relative, so the log does not leak the local machine layout.
const ROOT_PREFIXES = [...new Set([ROOT + sep, ROOT.split(sep).join('/') + '/'])];
const relativize = (s) => ROOT_PREFIXES.reduce((out, p) => out.split(p).join(''), s);

function run(cmd, cmdArgs, input) {
  const res = spawnSync(cmd, cmdArgs, {
    cwd: ROOT,
    input,
    encoding: 'utf8',
    shell: SHELL,
    timeout: 300_000,
    env: { ...process.env, FORCE_COLOR: '0' },
  });
  return { ok: res.status === 0, output: relativize(`${res.stdout ?? ''}\n${res.stderr ?? ''}`.trim()) };
}

function askModel(prompt) {
  const cliArgs = ['-p', '--output-format', 'text', '--max-turns', '1'];
  if (MODEL) cliArgs.push('--model', MODEL);
  const res = run(MODEL_CMD, cliArgs, prompt);
  if (!res.ok) throw new Error(`Model CLI failed:\n${res.output}`);
  const match = res.output.match(/```(?:ts|typescript)?\s*\n([\s\S]*?)```/);
  if (!match) throw new Error(`No code block in the model answer:\n${res.output}`);
  return match[1].trimEnd() + '\n';
}

function check() {
  const tsc = run('npx', ['tsc', '--noEmit']);
  const tscErrors = tsc.output.split('\n').filter((l) => l.includes(specRel)).join('\n');
  if (!tsc.ok && tscErrors) return { ok: false, stage: 'typecheck', output: tscErrors };
  // Own output dir per case: Playwright cleans its output dir on start, so parallel runs would delete each other's traces.
  const pw = run('npx', ['playwright', 'test', specRel, '--project=bonus', '--reporter=line', '--retries=0', `--output=test-results/text2pw-${name}`]);
  return { ok: pw.ok, stage: 'playwright', output: pw.output };
}

const tail = (s, n = 60) => s.split('\n').slice(-n).join('\n');
const log = [`# text2pw: ${name}`, '', '## Input', '', '```text', testCase, '```'];

let prompt = basePrompt();
let result;
for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
  console.log(`[${name}] attempt ${attempt}: asking ${MODEL_CMD}...`);
  const code = askModel(prompt);
  writeFileSync(specPath, code);
  result = check();
  console.log(`[${name}] attempt ${attempt}: ${result.ok ? 'PASSED' : `FAILED at ${result.stage}`}`);

  log.push('', `## Attempt ${attempt}: ${result.ok ? 'passed' : `failed (${result.stage})`}`, '', '```ts', code.trimEnd(), '```');
  log.push('', '```text', tail(result.output), '```');
  if (result.ok) break;

  prompt = `${basePrompt()}

Your previous version of ${specRel}:
\`\`\`ts
${code}\`\`\`

It failed at the ${result.stage} stage with:
\`\`\`text
${tail(result.output, 40)}
\`\`\`

Fix the test. If the failure shows that the APPLICATION behaves differently from the expected result
in the test case, do NOT change the assertion to match the app: keep asserting the expected result.
Answer with exactly one fenced \`\`\`ts code block.`;
}

log.push('', '## Result', '', result.ok ? `Passed: ${specRel}` : `Still failing after ${MAX_ATTEMPTS} attempt(s). Needs a human.`);
writeFileSync(logPath, log.join('\n') + '\n');
console.log(`[${name}] spec: ${specRel}`);
console.log(`[${name}] log:  test-results/text2pw/${name}.md`);
process.exit(result.ok ? 0 : 1);
