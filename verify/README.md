# Real Git verification

Run from the repository root with Git on `PATH` and Node.js 26 (the CI version).
Node loads the TypeScript scenario directly. The verifier needs no npm install.

```sh
git --version
node --test verify/git/*.test.mjs
```

Each test creates a repository in `verify/tmp-*` and a private home in the OS
temporary directory. The runner disables system Git config, supplies a local
identity, starts on `main` and removes both directories in `finally`. All Git
operations are local. The frontend and verifier run in separate CI jobs.

## Coverage

- **01** compares every step of `src/scenarios/branches.ts` with Git output,
  commit parents, branch tips, HEAD, status and reflog. The test maps actual
  object names to the scenario's logical IDs.
- **02–08** use standalone examples of staging, stash, fast-forward and
  divergent merges, rebase, conflicts, detached HEAD, reset, reflog recovery,
  cherry-pick and revert. Only 01 has a scenario file in this checkout.
  The remaining checks use the workflows and the Command & Recovery Map
  in `src/ui/recovery.ts`.
- **05 and 09** have seven version-specific checks. They cover the post-resolution
  `git merge --continue` hint, `@{p}`, `--follow=merges`, automatic blame
  exclusions, `git history squash --dry-run`, `--ref-storage-format` and
  default reflog expiry.

The suite reads `git --version` and compares version numbers numerically.
Git 2.98.0 and newer must pass all seven checks. Older versions report each
one as skipped with `requires Git >= 2.98.0 (detected x.y.z)`. The merge
conflict, resolution and continuation still run on older Git.
