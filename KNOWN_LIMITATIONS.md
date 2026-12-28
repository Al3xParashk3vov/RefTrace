# Known limitations

- **Simulation.** The graph and terminal replay fixed snapshots with logical
  commit IDs such as `c1`. This keeps the static bundle small and makes each
  lesson repeatable. There is no browser-side WebAssembly Git engine, shell
  or access to your repository. The displayed IDs only apply within a lesson.
- **Verification coverage.** Scenario 01 has a step-by-step comparison with
  real Git. The other scenarios have selected workflow checks. A passing run
  does not certify every terminal line or graph snapshot.
- **Git versions.** Local and CI runs use the Git executable on their own PATH.
  Below 2.98.0 the verifier skips seven checks covering the merge hint,
  `@{p}`, rename tracking through merges, blame exclusions, squash previews,
  ref storage and reflog expiry. A green run with skips leaves those behaviors
  unverified on that runner. The browser shows the same lessons regardless of
  the installed Git version. Git 3.0 material is a preview.
- **Small screens.** The SVG graph keeps commit labels readable by allowing
  horizontal overflow. When HEAD moves, the view follows it. Swipe inside
  the graph or focus it and use ← and → to inspect earlier commits. Comparing
  distant branches can require repeated scrolling.
- **Curriculum.** Nine walkthroughs and 16 recovery guides cover specific
  starting states. The app cannot detect local changes, remotes or team
  policies. Check each guide’s assumptions before running a copied command,
  especially one that discards edits or rewrites history.
