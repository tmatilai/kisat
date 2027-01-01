# Shims to delete

A shim is temporary code that keeps a stored link, view state or record working after a breaking
change (`AGENTS.md`, "A breaking change keeps users working"). Delete a shim on any day after its
date, and delete its row in the same commit.

Every Tuesday, `.github/workflows/shims.yml` opens an issue labelled `shim` for each row past its
date. The issue's title is "Delete the <shim> shim (after <date>)" and its body starts with "Delete
<what goes>.", so write the cells to fit those sentences.

| after | shim | what goes |
| ----- | ---- | --------- |
