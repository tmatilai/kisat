# Shims to delete

A shim is temporary code that keeps a stored link, view state or record working after a breaking
change (`AGENTS.md`, "A breaking change keeps users working"). Delete a shim on any day after its
date, and delete its row in the same commit.

Every Tuesday, `.github/workflows/shims.yml` opens an issue labelled `shim` for each row past its
date. The issue's title is "Delete the <shim> shim (after <date>)" and its body starts with "Delete
<what goes>.", so write the cells to fit those sentences.

| after      | shim                  | what goes                                                                                                     |
| ---------- | --------------------- | ------------------------------------------------------------------------------------------------------------- |
| 2026-12-15 | `/sarjat` redirect    | the redirect in `worker.js`, its `run_worker_first` line and its Worker test                                  |
| 2026-12-15 | relay-formula key     | the third find in `groupForKey` and its test                                                                  |
| 2026-12-17 | cup club page         | the `/c/<compId>/cup/<orgId>` pattern in `parseRoute`, its test and `probe-cup.js`'s check                    |
| 2026-12-18 | `/api/clubs` endpoint | the route in `worker.js`, `handleClubs` and its Worker test                                                   |
| 2026-12-31 | cover filed at 30     | the `filed` test in `coversStart` and its test                                                                |
| 2026-12-31 | D.M.YYYY day path     | the redirect in `worker.js`, `legacyDayPath`, its test and the Worker test                                    |
| 2026-12-31 | `/aidat` redirect     | the redirect in `worker.js`, its `run_worker_first` line, its Worker test and `probe-aitataulukko.js`'s check |
| 2027-01-01 | piirit view-state     | the `?? v?.piirit` in `normalizeCompView`, the bare id in `normalizeScopes` and their test                    |
| 2027-01-19 | start-key offset      | `startKeyOf`, the second find in `groupForKey`, the stored-count move in `renderLaps` and their test          |
