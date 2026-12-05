# Production auto-deploy of `main` is paused

`vercel.json` sets `git.deploymentEnabled.main = false`, so pushing or merging to `main` no longer starts a Vercel
production build. The live site keeps serving its last good deployment.

**Why:** the production build runs `scripts/build-working-content.ts`, which refuses to publish the working clinical
catalog until independent clinical, publisher and source-rights approvals are recorded
("REFUSING production build of unapproved clinical working catalog"). Every `main` build therefore ended in a red
Error. The refusal is intentional and is not bypassed here; this setting only stops the build from being attempted.

**To resume:** once the approvals are recorded, remove the `git` block (`deploymentEnabled`) from `vercel.json` and merge. Manual redeploys still run the same publication check.
