# Update protocol

Deterministic script-assisted ledger workflow. Re-runnable on any device; never store secret values.

## Preconditions

- `git checkout main && git pull --ff-only` in `/.agents/free-models-ledger/`. Never collect on a dirty tree.
- Confirm today's date (`date -I`) and hostname.

## Step 1: host and gateway refresh

Run `fm-sync` to refresh `/usr/local/share/fm/catalog.json` and `/usr/local/share/fm/modelsdev.json` using `OMNIROUTE_API_KEY` (from env, `~/.omniroute/.env`, or `auth.json`; fails closed if missing).

Useful live probes:
- `opencode --version`, `opencode auth list`, `opencode debug agents`, `opencode models`
- `omniroute health`, `omniroute providers status`
- `fm-models --free --json`

Record configured gateway connections (14) separately from model-exposing providers (7). A gateway ref is usable only after a live chat call returns non-empty content.

## Step 2: regenerate snapshot and AUTO blocks

Run `node scripts/sync-ledger.mjs`.

The script reads `/usr/local/share/fm/catalog.json`, `/usr/local/share/fm/modelsdev.json`, live `opencode models`, live `opencode debug agents`, `opencode.json`, `agents/documents.md`, and `omniroute` status to deterministically update `snapshot.json` and regenerate these four regions of `LEDGER.md`:

| Region | Content |
| :--- | :--- |
| `AUTO:inventory` | One row per distinct live Console free chat model (ctx, out, input, tools, host variants, released, policy, canonical) |
| `AUTO:cards` | One concise card per Console free chat model (invoke ref, weights, route/notes) |
| `AUTO:devices` | Host OS, OpenCode/OmniRoute versions, config defaults, live agent roster, local ports |
| `AUTO:stats` | Free chat counts, CLI totals, gateway connection counts, active/expired promos, credential expiries |

Human-owned sections (Domains, Shortlist, Gateway notes, Step Budget & Policy, Promotions & Expiries, Archive, Privacy & Provenance) are updated only when routing facts change.

## Step 3: diff and history

Compare the updated free set against the newest file in `history/`. When the free set changes, archive the snapshot as `history/<YYYY-MM-DD>-<device>.snapshot.json` (append-only; never rewrite or delete prior files) and append an entry to `CHANGELOG.md`.

## Step 4: verify and commit

Run `node scripts/verify-ledger.mjs` and `./test.sh` (which runs `verify-ledger.mjs`, `jq`, `agent-verify`, and `sg scan`).

Validation checklist (V1-V13):
- V1: valid JSON in `snapshot.json` and `history/*.json`; distinct free count equals `AUTO:inventory` and `AUTO:cards` counts.
- V2: shortlist, `opencode.json`, and `documents.md` refs resolve in `opencode models` (skipping offline local `ornith`/`lfm3`) and Console refs are zero-price; `/root/.config/opencode/agents/documents.md` is symlinked.
- V3: `LEDGER.md` `AUTO` blocks match `snapshot.json`; `big-pickle` exclusion count is consistent.
- V4: all 4 `BEGIN AUTO` / `END AUTO` marker pairs (`inventory`, `cards`, `devices`, `stats`) are intact.
- V5: `CHANGELOG.md` entry exists; `catalog.providers` sums to `totalModels`; `hy4` `openWeights: true`; `hostVariants` empty for models rejecting `reasoningEffort`; `host.agents` matches `opencode debug agents`.
- V6: zero hardcoded secrets across repo, `/usr/local/share/fm/sync.mjs`, and `opencode.json`.
- V7: archive entries state reasons; `/LEDGER.md` symlinks to `/.agents/free-models-ledger/LEDGER.md`.
- V8: gateway connections with expiry dates appear in Section 6; expiry alerts raised for expired/expiring promos and credentials.
- V9: `snapshot.catalog.totalModels` matches live `opencode models` count.
- V10: the three routed Console API prefixes carry equal free chat counts.
- V11: gateway connections have state and notes; `MODEL_ROUTING.md` compaction matches `opencode-college/seaglass-alpha-free`.
- V12: gateway connection count and model-provider count are recorded separately.
- V13: gateway shortlist refs carry dated provenance; `LEDGER.md` stays under 15 KB.

Commit as `snapshot(YYYY-MM-DD): +N -M K changed` on `main`. Do not force-push.
