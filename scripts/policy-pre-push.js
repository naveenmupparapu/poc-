'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execSync } = require('child_process');

let validate, validateHeader;
try {
  const validator = require('../out/validator.js');
  validate = validator.validate;
  validateHeader = validator.validateHeader;
} catch (e) {
  console.error('Policy pre-push: validator not found. Run "npm run compile" in the extension folder first.');
  process.exit(1);
}

const workspaceRoot = process.argv[2] || process.cwd();
const policyPath = path.join(workspaceRoot, '.vscode', 'policy.json');
const pushBlockedSentinel = path.join(workspaceRoot, '.policy-push-blocked');

let rules = [];
let headerSections;

try {
  if (fs.existsSync(policyPath)) {
    const config = JSON.parse(fs.readFileSync(policyPath, 'utf8'));
    if (Array.isArray(config.rules)) rules = config.rules;
    if (config.header && Array.isArray(config.header.requiredSections)) headerSections = config.header.requiredSections;
  }
} catch (_) {}

if (rules.length === 0) {
  rules = [
    { id: 'no-todo', pattern: 'TODO|FIXME|HACK', message: 'Unresolved TODO/FIXME not allowed' },
    { id: 'no-console', pattern: 'console\\.log', message: 'console.log not allowed' },
    { id: 'no-eval', pattern: '\\beval\\s*\\(', message: 'eval() is prohibited' },
    { id: 'no-debugger', pattern: 'debugger', message: 'debugger must be removed' },
  ];
}

function getFilesToValidate() {
  const lines = fs.readFileSync(0, 'utf8').trim().split(/\r?\n/).filter(Boolean);
  const seen = new Set();
  for (const line of lines) {
    const parts = line.split(/\s+/);
    if (parts.length < 4) continue;
    const localSha = parts[1];
    const remoteSha = parts[3];
    try {
      let out;
      if (/^0+$/.test(remoteSha)) {
        out = execSync(`git diff-tree --name-only -r ${localSha}`, { cwd: workspaceRoot, encoding: 'utf8', maxBuffer: 1024 * 1024 });
      } else {
        out = execSync(`git diff --name-only ${remoteSha}..${localSha}`, { cwd: workspaceRoot, encoding: 'utf8', maxBuffer: 1024 * 1024 });
      }
      for (const p of out.trim().split(/\r?\n/)) {
        const t = p.trim();
        if (t) seen.add(t);
      }
    } catch (_) {}
  }
  return [...seen];
}

function blockPush() {
  try {
    fs.writeFileSync(pushBlockedSentinel, Date.now().toString(), 'utf8');
  } catch (_) {}
  try {
    const globalSentinel = path.join(os.homedir(), '.policy-push-blocked');
    fs.writeFileSync(globalSentinel, workspaceRoot, 'utf8');
  } catch (_) {}
  console.error('Push blocked: policy violations. Fix before pushing. In VS Code: Policy → Show Compliance.');
  process.exit(1);
}

let files;
try {
  files = getFilesToValidate();
} catch (_) {
  process.exit(0);
}

for (const rel of files) {
  const filePath = path.join(workspaceRoot, rel);
  if (!fs.existsSync(filePath)) continue;
  let text;
  try {
    text = fs.readFileSync(filePath, 'utf8');
  } catch (_) {
    continue;
  }
  const results = validate(text, rules);
  const headerResult = validateHeader(text, rel, headerSections);
  const isHardBlock = !headerResult.headerExists;
  const isSoftBlock = headerResult.headerExists && headerResult.missingSectionCount >= 2;
  const hasWarn = headerResult.headerExists && headerResult.missingSectionCount === 1 || results.length > 0;
  if (isHardBlock || isSoftBlock || hasWarn) {
    blockPush();
  }
}
process.exit(0);
