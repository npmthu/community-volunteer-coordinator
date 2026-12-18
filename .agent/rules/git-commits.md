---
name: thoughtful-commits
description: Create small, logical, reviewable Git commits following the CVC-000 commit message convention.
---

# Git Commit Guidelines

## 1. Commit Message

Every commit MUST follow this format:

`CVC-000: short and sweet description`

Rules:

- Use the ticket ID from the task or branch. Never invent one.
- Keep descriptions short, clear, and meaningful.
- Use imperative mood.
- No conventional commit prefixes (`feat:`, `fix:`, etc.).
- If the ticket ID is unknown, ask the user.

Examples:

- `CVC-123: add volunteer schedule filtering`
- `CVC-123: fix timezone conversion`
- `CVC-123: improve empty state messaging`

## 2. Commit Size

**Maximum: 200 changed lines per commit.**

Calculate using:

`Insertions + Deletions <= 200`

Rules:

- If changes exceed 200 lines, split them into smaller logical commits.
- Never split arbitrarily just to satisfy the limit.
- Group changes by purpose, not by file.
- Each commit should represent one cohesive, independently reviewable unit.
- If a logical change cannot reasonably fit within the limit, ask for approval before exceeding it.

## 3. Commit Quality

Every commit MUST be:

- **Focused:** One logical purpose.
- **Small:** Easy to review.
- **Self-contained:** No unrelated changes.
- **Understandable:** Clear intent from its message and diff.

Prefer separating:

- Refactoring from behavioral changes.
- Features from unrelated bug fixes.
- Implementation from unrelated documentation updates.

Avoid meaningless commits or breaking a feature across commits unnecessarily.

## 4. Workflow

Before committing:

1. Inspect changes:

   ```bash
   git status --short
   git diff
   git diff --cached
   ```

2. Group changes into logical commits.

3. Stage selectively. Do not include unrelated user changes.

4. Verify staged contents and size:

   ```bash
   git diff --cached --stat
   git diff --cached --numstat
   ```

5. Ensure insertions + deletions do not exceed 200.

6. Commit using the required format:

   ```bash
   git commit -m "CVC-123: meaningful description"
   ```

7. Verify:
   ```bash
   git status --short
   git log -n 5 --oneline
   ```

## 5. Restrictions

- Never silently discard or modify unrelated user changes.
- Never exceed the 200-line limit without explicit approval.
- Never amend, rebase, or rewrite existing history unless requested.
- Never force-push or push unless requested.
- Never commit secrets or credentials.
- Never create empty commits.
- Never claim tests passed if they were not run.

## 6. Final Report

Summarize created commits, their change sizes, and test results.

Example:

```text
Created 2 commits:

1. CVC-123: add schedule filtering (+85 / -12)
2. CVC-123: add filtering tests (+65 / -8)

All commits are within the 200-line limit.
Tests: Passed.
Working tree: Clean.
```

## Golden Rule

A commit is a meaningful unit of work, not a container for everything changed during a coding session.

**Prefer small, logical commits that are easy for another developer to review.**
