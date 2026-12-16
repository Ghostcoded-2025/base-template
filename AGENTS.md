# Agent instructions

Factory skills come from `Sublevel-Systems/software-factory` plugin `0.0.0`, pinned to `v0.0.0`.

## Factory plugin setup (once per clone)

Factory skills come from the `software-factory` plugin, pinned to `v0.0.0`.

- **Claude Code:** committing `.claude/settings.json` turns the plugin on but does not download it. In each new clone run:
  `claude plugin install software-factory@sublevel-systems --scope project`
  Then check with `claude plugin list`. Start a new session, or run `/reload-plugins`.
- **Cursor:** the project plugin entry is in `.cursor/settings.json`. Reload the window after cloning or after the pin changes, and confirm `software-factory` shows under Customize.
- **Cloud agents:** see the install test record in the factory repo for whether cloud loads the plugin or needs the fallback copies.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `Ghostcoded-2025/base-template` (via `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` at the repo root and ADRs in `docs/adr/`. See `docs/agents/domain.md`.
