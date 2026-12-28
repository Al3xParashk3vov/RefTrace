# RefTrace

Predict what a Git command will change, then step through the result. RefTrace
shows how HEAD, branch tips, the index and files on disk can tell different
stories about the same commit.

**Live demo** · `[https://<your-site>.onrender.com](https://reftrace.onrender.com/)` (pending deployment)

- **Graph Explorer** pairs a commit graph with a simulated terminal, repository
  state and prediction questions. Try scenario 04 to see two histories produce
  the same files. Use Back and Next step or ← and →. With the graph focused,
  the arrows scroll it horizontally.
- **Command & Recovery Map** has 16 searchable guides. Search for a situation
  like “detached HEAD”, check the assumptions and copy one command at a time.

## Scenarios

| # | Walkthrough | Git trap |
| --- | --- | --- |
| 01 | Branches and detached HEAD | Creating a branch adds a name at the current tip. The next commit advances only the checked-out branch. |
| 02 | Three trees in action | One file can have both staged and unstaged hunks. A plain commit records only the staged version. |
| 03 | Soft, mixed and hard reset | Moving a branch back can leave edits staged, unstage them or discard them, depending on the reset mode. |
| 04 | Merge vs rebase | Identical file contents can hide different parents. Rebase replays commits with new IDs. |
| 05 | Merge conflicts and continuation | Editing conflict markers leaves the index unresolved until you stage the file. The merge still needs to finish. |
| 06 | Detached HEAD rescue | A detached commit leaves the branch behind. Create a branch at the new tip before switching away. |
| 07 | Reflog rescue after a hard reset | The local reflog can recover an old commit. It never recorded discarded unstaged edits. |
| 08 | Cherry-pick vs revert | Cherry-pick copies a change onto a new parent. Revert adds an inverse commit and preserves shared history. |
| 09 | Git 2.98 and a 3.0 preview | A push target can differ from the upstream. Merge renames and formatting changes can obscure a line’s history. |

## Screenshots

| Graph Explorer | Command & Recovery Map |
| --- | --- |
| [![Merge and rebase comparison before replaying a commit](docs/screenshots/graph-explorer.png)](docs/screenshots/graph-explorer.png) | [![Three recovery guides matching merge](docs/screenshots/recovery-map.png)](docs/screenshots/recovery-map.png) |

## Run locally

Use Node.js 26 and npm. From the repository root, install the locked dependencies
and start Vite.

```sh
npm ci --no-audit --no-fund
npm run dev
```

Run the frontend checks and preview the production build.

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm run preview
```

Run the [Git verifier](verify/README.md) separately with Git on the PATH.
It needs no npm install.

```sh
git --version
node --test verify/git/*.test.mjs
```

## Architecture and verification

- **Browser** — TypeScript types in `src/core/scenario.ts` describe each snapshot.
  The registry in `src/scenarios/` validates commit references, graph structure
  and prediction answers. React components in `src/ui/` render these snapshots
  using stable IDs such as `c1` and `c2`. No backend, Git process or external API
  runs on behalf of the browser.
- **Real Git** — `verify/git/` runs the CLI in disposable local repositories with
  isolated configuration. Scenario 01 compares every step against Git, mapping
  object IDs to logical IDs. The other checks exercise selected workflows
  independently, including conflicts, resets and recovery.
- **CI** — On pushes and pull requests, [GitHub Actions](.github/workflows/ci.yml)
  runs separate frontend and Git jobs. The verifier reads `git --version` at
  runtime. Git 2.98.0 or newer must pass all seven version-specific checks.
  Older versions skip those seven with the detected version in the report.
  The merge conflict, resolution and continuation still run.

See [known limitations](KNOWN_LIMITATIONS.md) for coverage and version caveats.

## Render Static Sites

Use Node.js 26, set the build command to `npm ci --no-audit --no-fund && npm run build`
and publish `dist/`. Replace the live demo placeholder with the assigned Render URL.
