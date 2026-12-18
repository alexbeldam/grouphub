Fixes #
<!-- Issue number this PR closes, e.g. "Fixes #12". Delete this line if the PR doesn't close a tracked issue (a dependency bump, a CI-only change, and similar). -->

## Summary

Describe the change in 1 short paragraph.

Explain the problem and the outcome at a high level.

---

## What's included

List the concrete changes as bullets.

-
-

---

## Test plan

Add a checklist of how this was validated.

- [ ]
- [ ]

---

## Checklist

- [ ] Tests were written first and cover the new behavior
- [ ] `pnpm format:check`, `pnpm typecheck` and `pnpm test` pass with no warnings
- [ ] `pnpm db:test` passes (if the database changed)
- [ ] Schema changes are a new migration with a pgTAP test, and `pnpm types:gen` output is committed
- [ ] New failure modes have a stable error code, a client mapping and a test
- [ ] New or changed pt-BR strings are listed under "What's included" (ignore if none)
- [ ] UI changes follow the [style guide](../docs/style-guide.md) and are checked at 360px to 430px
- [ ] No secrets, invite codes, phone numbers or `.env*` files are committed
