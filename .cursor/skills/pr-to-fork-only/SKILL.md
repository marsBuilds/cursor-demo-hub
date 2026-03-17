---
name: pr-to-fork-only
description: Create pull requests for this project only in the forked repository marsBuilds/cursor-demo-hub. Use when the user asks to create, open, or manage a PR for cursor-demo-hub.
---

# PR To Fork Only

When working in this project, always create PRs in the fork repository `marsBuilds/cursor-demo-hub`, not upstream.

## Required Target

- Repository: `marsBuilds/cursor-demo-hub`
- Base branch: `main` (unless the user explicitly asks for a different base)
- Head branch: current working branch (or user-specified branch)

## PR Workflow

1. Confirm repo context:
   - Run `git remote -v`
   - Verify `origin` is `https://github.com/marsBuilds/cursor-demo-hub.git`
2. Check branch and diffs:
   - Run `git status --short --branch`
   - Run `git diff --staged && git diff`
   - Run `git log --oneline --decorate -n 15`
3. Push branch to fork if needed:
   - `git push -u origin HEAD`
4. Create PR in fork explicitly with `-R`:
   - `gh pr create -R marsBuilds/cursor-demo-hub --base main --head <branch> --title "<title>" --body "<body>"`
5. Verify PR target after creation:
   - `gh pr view --repo marsBuilds/cursor-demo-hub --json url,baseRefName,headRefName,headRepositoryOwner`

## Hard Guardrails

- Never rely on implicit `gh` defaults for repository selection.
- Always pass `-R marsBuilds/cursor-demo-hub` on PR commands (`gh pr create`, `gh pr view`, `gh pr status`).
- If a PR was accidentally created against upstream, create a new PR in the fork and share the fork PR URL.

## Response Format

When done, return:

- The PR URL in `marsBuilds/cursor-demo-hub`
- Base and head branches
- A one-line note confirming it targets the fork
