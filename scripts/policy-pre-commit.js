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
  console.error('Policy pre-commit: validator not found. Run "npm run compile" in the extension folder first.');
  process.exit(1);
}

const workspaceRoot = process.argv[2] || process.cwd();
const policyPath = path.join(workspaceRoot, '.vscode', 'policy.json');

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

let staged;
try {
  staged = execSync('git diff --cached --name-only', { cwd: workspaceRoot, encoding: 'utf8' }).trim().split(/\r?\n/).filter(Boolean);
} catch (_) {
  process.exit(0);
}

for (const rel of staged) {
  const filePath = path.join(workspaceRoot, rel);
  if (!fs.existsSync(filePath)) continue;
  const text = fs.readFileSync(filePath, 'utf8');
  const results = validate(text, rules);
  const headerResult = validateHeader(text, rel, headerSections);
  const isHardBlock = !headerResult.headerExists;
  const isSoftBlock = headerResult.headerExists && headerResult.missingSectionCount >= 2;
  if (isHardBlock || isSoftBlock || results.length > 0 || (headerResult.headerExists && headerResult.missingSectionCount === 1)) {
    try {
      fs.writeFileSync(path.join(workspaceRoot, '.policy-commit-blocked'), Date.now().toString(), 'utf8');
    } catch (_) {}
    try {
      fs.writeFileSync(path.join(os.homedir(), '.policy-commit-blocked'), workspaceRoot, 'utf8');
    } catch (_) {}
    console.error('Policy violations exist — fix before staging/committing/pushing');
    process.exit(1);
  }
}
process.exit(0);
