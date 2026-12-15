# Working on Serbia Civ

Serbia Civ is a static, offline-capable atlas. Work from the repository root. The browser runs the tracked HTML, CSS and ES modules in `dist/` directly. Keep that directory intact. The existing site serves it according to `.openai/hosting.json`.

## Choose the relevant workflow

The repository skills live in `.agents/skills/`. Open the matching `SKILL.md` when its guidance applies. A new gallery may also need the map workflow. A catalogue expansion usually needs only the cultural workflow.

| Task | Skill |
| --- | --- |
| Curate works, museums, buildings or memorials and prepare credited previews | [$serbiaciv-cultural-lens](.agents/skills/serbiaciv-cultural-lens/SKILL.md) |
| Add or refresh a statistical measure, source extract or municipal calculation | [$serbiaciv-statistical-lens](.agents/skills/serbiaciv-statistical-lens/SKILL.md) |
| Implement a new map view, markers, controls, previews or link restoration | [$serbiaciv-map-lens](.agents/skills/serbiaciv-map-lens/SKILL.md) |
| Check geographic coverage, missing observations, duplicates or source freshness | [$serbiaciv-data-audit](.agents/skills/serbiaciv-data-audit/SKILL.md) |
| Prepare a release, refresh guides or verify a requested publication | [$serbiaciv-release](.agents/skills/serbiaciv-release/SKILL.md) |

## Project conventions

- Start with `git status --short --branch` and review existing changes. Stage the paths you worked on. Keep temporary downloads, original photos, browser profiles and unrelated outputs out of commits.
- For generated data, edit the source extract or builder in `data/` or `scripts/`, rebuild the affected snapshot and review the diff. The curated cultural catalogues in `dist/data/` are maintained directly. Keep their image IDs, local WebP previews, credits and source notes together.
- Preserve area IDs, lens IDs, URL parameters and storage keys used by saved views. Match the level of geography and reference period to the source. Distinguish unavailable observations from zero. Preserve the atlas's explicit boundary and statistical coverage notes.
- Use the existing English, Serbian Latin and Serbian Cyrillic paths. Shared messages live in `dist/serbian.js`. See `dist/language.js` for script conversion and place names. Keep canonical identifiers independent of display text. Escape source data before inserting it into HTML.
- For visible changes, check both the desktop map and phone controls. Keep `README.md`, the hosted `dist/readme.html`, relevant screenshots and source notes consistent with the affected feature. Verify totals against the records.

## Run and verify

Use Node.js 20 or later and Python 3. Run the relevant focused checks first. The [README](README.md#run-locally) covers dependencies.

| Command | When to use it |
| --- | --- |
| `npm run dev` | Serve `dist/` at `http://127.0.0.1:4173/`. |
| `npm run offline` | Regenerate the tracked manifest after the last change to an included file under `dist/`. |
| `npm test` | Check data, map logic, language and the offline inventory. |
| `npm run check:browser` | With the server running, exercise the UI, shared links, mobile layouts and offline operation in Playwright. |
| `npm run data` | Rebuild the broader dataset when needed. This can download sources and change many snapshots. |

Check `git diff --check` and review staged files before committing. When asked to commit regularly, use focused, tested milestones. Treat GitHub and Sites as separate destinations. Follow the user's instructions for pushing and publishing, and verify each requested destination before reporting success.
