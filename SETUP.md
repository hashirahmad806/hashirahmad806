# How this profile updates

`.github/workflows/activity.yml` runs every six hours and after each push to `main`. It draws two graphics from
GitHub's contribution data and publishes them to the `output` branch:

- `activity.svg`: totals, streaks and the last 30 days, drawn by `scripts/activity.mjs`
- `github-contribution-grid-snake*.svg`: the contribution snake, drawn by `Platane/snk`

It uses the token GitHub provides to every workflow, so there is no secret to set up. To refresh the graphics by hand,
open **Actions → Update activity graphics → Run workflow**.
