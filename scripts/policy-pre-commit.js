'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execSync } = require('child_process');

let validate;
try {
  const validator = require('../out/validator.js');
  validate = validator.validate;
} catch (e) {
  console.error('Policy pre-commit: validator not found. Run "npm run compile" in the extension folder first.');
  process.exit(1);
}

const DEFAULT_RULES = [
  { id: 'TX-VALIDATE-001', pattern: '(?!)', message: 'Input validation & business logic', severity: 'pass' },
  { id: 'API-USAGE-007', pattern: 'deprecatedFunction|old_api_method', message: 'Use of deprecated interfaces', severity: 'warn' },
  { id: 'SEC-DEP-004', pattern: '"dependencies"\\s*:\\s*\\{', message: 'Introduction of unvetted dependencies', severity: 'soft' },
  { id: 'SEC-CRITICAL-001', pattern: '(password|api_key|secret)\\s*=\\s*["\'][^"\']+["\']', message: 'Secrets & PII exposure', severity: 'hard' },
];

const workspaceRoot = process.argv[2] || process.cwd();
const policyPath = path.join(workspaceRoot, '.vscode', 'policy.json');

let rules = [];

try {
  if (fs.existsSync(policyPath)) {
    const config = JSON.parse(fs.readFileSync(policyPath, 'utf8'));
    if (Array.isArray(config.rules)) rules = config.rules;
  }
} catch (_) {}

if (rules.length === 0) {
  rules = DEFAULT_RULES;
}

const ruleSeverity = {};
rules.forEach((r) => { ruleSeverity[r.id] = r.severity || 'warn'; });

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
  const hasBlockingViolation = results.some((r) => {
    const sev = ruleSeverity[r.ruleId];
    return sev === 'hard' || sev === 'soft' || sev === 'warn';
  });
  if (hasBlockingViolation) {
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
