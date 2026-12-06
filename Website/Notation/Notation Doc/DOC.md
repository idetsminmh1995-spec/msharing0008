# M Sharing Notation Engine — Work Record

## Phase 0 — Folders and baseline (2026-12-07)

**Status:** Complete.

### Technology

- Runtime: Node.js 24.22.3 (non-UI).
- Language: TypeScript 5.7.2, `strict`, `NodeNext`.
- Dev dependencies: `typescript` 5.7.2 and `@types/node` 22.10.2 (development only).
- Build: `tsc` to `dist/`.
- Test runner: Node's built-in `node --test`.
- Verification: `npm run verify` = typecheck + build + test.

### Folders

- `Website/Notation/Notation Engine/` — code, tests, fixtures, and `third_party/` (added in Phase 6).
- `Website/Notation/Notation Doc/` — this record and future evidence.
- `Website/Notation/Notation Plan/` — `NOTATION_ENGINE_PLAN.md`.

### Baseline

- The earlier Notation Engine files are removed from the working tree. They remain in git history (`4569873` and earlier) as reference only.
- The public entry point is `src/index.ts` and is intentionally empty; the public API is added in Phase 3.
- `npm install` was run once; `npm run verify` passes from a clean install.

### Evidence

```text
npm run verify
  typecheck -> pass
  build -> pass
  test -> 2 passed, 0 failed
```

### Next step

Phase 1 (music model, timing, validation) starts only after the owner says it is ready, per Section 11 of the plan.
