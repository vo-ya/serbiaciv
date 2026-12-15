---
name: serbiaciv-release
description: Prepare or verify a Serbia Civ release, refresh the README and illustrated guide, check offline packaging and browser flows, or coordinate requested GitHub pushes and Sites republication. A readiness review stays local.
---

# Prepare a Serbia Civ release

Identify the requested outcome and current state from the conversation, `git status --short --branch`, the upstream and the diff. Distinguish local readiness, pushing to GitHub and updating the hosted atlas. Carry out the stages the user authorized. A successful GitHub push alone does not establish which version Sites serves.

## Check a candidate

- For user-visible changes reconcile `README.md` and `dist/readme.html` with the real data, labels, source notes and usage. The README uses public atlas links and `dist/screenshots/` paths. The hosted guide uses relative links and `screenshots/` paths. Count distinct locations separately from venues and records. Capture affected views from the running app after fonts and photos have loaded. Preserve attribution.
- From the repository root run `node .agents/skills/serbiaciv-release/scripts/check-guide.mjs`. This [local check](scripts/check-guide.mjs) tests gallery links against the actual model and verifies screenshot files. Open affected links in the browser as well to check restored UI, language, scroll and camera state.
- After the last served-file edit run `npm run offline` and review `dist/offline-files.json`. Then run `npm test`. The manifest includes screenshot and preview bytes. Avoid regenerating datasets for a documentation change.
- For an atlas release run `npm run dev` and `npm run check:browser` in separate terminals, following the [README](../../../README.md#browser-tests). The suite uses an isolated Playwright context. Check the changed flows on desktop and phone, including link reload and offline use. If a check fails, fix the cause and repeat the affected checks. Report any untested behaviour.
- Review `git diff --check` and the staged changes, including untracked files intended for publication. Keep local artifacts, credentials and unrelated changes out. For an authorized push, use the intended branch and verify its upstream commit. Preserve work on a diverged remote.

## When the user requests Sites publication

Use the installed Sites skill for the actual workflow. This repository's `.openai/hosting.json` identifies the existing project and its static directory `dist`. Preserve its identity, domain and audience unless the user specifically requests changes.

1. Inspect the current hosted version and its source. Compare against the tested Git revision and resolve any independent hosted edits before syncing. Include intended deletions and newly tracked assets. Review the resulting diff in the Sites source checkout.
2. Follow the Sites tooling to commit, package, save and deploy the tested source to that project. Keep private credentials out of logs and files. Track GitHub and Sites revisions separately. If a call times out, inspect the existing version or deployment before attempting another publication.
3. Confirm terminal success and the returned URL. Compare the served `offline-files.json` version and changed datasets with the tested build, then sample actual preview files and exercise a changed deep link. Hosting can inject HTML scripts. Inspect differences before reporting a match.
4. Report what was tested, the Git revision, and the public link and version when deployed. A saved version without successful deployment is still unpublished. If blocked, identify the last confirmed stage and what remains.
