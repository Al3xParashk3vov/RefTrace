# RefTrace

Keep the app fully static. Render Static Sites publishes `dist/` after the install
and build commands below. Ship no backend, runtime Git process or external API calls.

## Verified commands

Verified with Node v26.14.0, npm 11.21.3 and Git 2.53.0.

- `npm ci --no-audit --no-fund` installs the locked dependencies.
- `npm run dev` starts Vite locally.
- `npm test` runs Vitest once. Remove `--passWithNoTests` when adding the first tests.
- `npm run typecheck` checks strict TypeScript without emitting files.
- `npm run lint` checks ESLint rules with zero warnings allowed.
- `npm run build` generates the static site in `dist/`.
- `npm run preview` serves the latest build locally.

Run tests, typecheck, lint and build before handing off changes.

## Boundaries

- `src/core/` owns scenario types, the stepper engine and validation. Keep it independent of React, the DOM and Git processes.
- `src/scenarios/` holds declarative scenario data using the core schema.
- `src/ui/` owns React components. Keep state transitions in core.
- `verify/` holds future real-Git checks. Use disposable repositories under `verify/tmp-*/` and keep verification out of the browser bundle.

## Guardrails

- Make the smallest relevant diff. Avoid unrelated refactors and repository-wide scans.
- Read only files named in the task. Stop and report the blocker after two failed attempts at the same problem.
- Never edit existing tests to make code pass.
- Never invent unverified Git behavior. Verify outputs and topology against real Git before publishing a scenario.
- Use stable logical commit IDs such as `c1` and `c2`. Never fabricate hashes.
- Set `minGitVersion` for version-specific behavior and verify on a supporting Git version.
- Keep strict typing. Do not use `any`.
- Never commit secrets, credentials or environment files.
