# Policy Validator

## How to run the policy check

### 1. Build the extension (do this in this repo)

Run in the **policy validation** repo (this folder), on your machine:

```bash
npm run compile
```
(No period or other character after `compile`.)

You only need to do this once per machine, or after you clone or pull this repo. Do **not** run it inside other project repos you push from.

### 2. Install Git hooks (in the repo you push from)

- Open the **project repo** you want to protect (the one you commit and push from) in Cursor.
- Press `Ctrl+Shift+P` → run **"Policy: Install Git pre-commit hook"**.
- This installs both pre-commit and pre-push hooks so policy runs on commit and push.

### 3. Run policy from the UI (only the popup above the status bar)

- To see **only** the popup above the status bar (and **not** the central white "Git: Policy violations exist..." dialog), use **Policy: Commit** or **Policy: Stage** from the Source Control title bar or Command Palette (`Ctrl+Shift+P`), **not** the default Commit button. Then you get a single notification above the status bar with **Open Fix Panel** / **Dismiss**.
- **Push:** `Ctrl+Shift+P` → **"Policy: Push to GitHub"** → Enter. If there are violations, a small popup appears above the status bar.
- **Commit / Stage:** Use **"Policy: Commit"** or **"Policy: Stage"** from the Command Palette or from the Source Control title bar. Same popup if there are violations.

### 4. Run policy from the CLI (popup when `git push` or `git commit` is blocked)

- In Cursor’s **integrated terminal**, go to your repo and run: `git commit` or `git push`.
- **Commit:** If the pre-commit hook blocks, you see the message in the terminal and a **popup** in Cursor within about 1 second (same message: **Policy violations exist — fix before staging/committing/pushing**, **Open Fix Panel** / **Dismiss**).
- **Push:** If the pre-push hook blocks (commits to push contain policy violations), you see the message in the terminal and the **same popup** in Cursor. The extension checks both the open workspace and the terminal’s current directory, so the popup appears even if the repo you pushed from is not the open folder. If you see "Everything up-to-date", there are no commits to push, so the hook does not block and no popup appears.

**Summary:** Run `npm run compile` in **this** (policy-validator) repo. Install hooks and use Push/Commit/Stage (UI or CLI) from your **project** repo.

---

## How to test the popup (commit and push)

1. **Install the extension** in Cursor (or run it from this repo via "Run Extension" and use the new window).
2. **Open your project repo** in Cursor (e.g. `C:\Users\Hi\python`) — the same folder where you run `git commit` and `git push`.
3. In the **policy validation** repo, run `npm run compile` once.
4. In your **project repo**, run **"Policy: Install Git pre-commit hook"** from the Command Palette (`Ctrl+Shift+P`).
5. **Test commit popup:** In the project repo, create or change a file so it has a policy violation (e.g. no header, or contains `console.log`). In Cursor’s terminal run:
   - `git add .`
   - `git commit -m "test"`
   - You should see the message in the terminal and **within about 2 seconds** the same message as a **popup** in Cursor (with **Open Fix Panel** / **Dismiss**).
6. **Test push popup:** Create a commit that has violations but bypass the commit hook: `git commit --no-verify -m "bad"`. Then run `git push`. The push should be blocked; you should see the message in the terminal and the **same popup** in Cursor.
