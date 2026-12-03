# Changelog

Newest first. One entry per run. Format: `snapshot(YYYY-MM-DD): +added -removed changed`.

## 2026-12-03, snapshot(2026-12-03): sync 205 refs, 15 gateway connections

- Refreshed live CLI catalog to 205 refs (109 Console [37 free], 95 gateway chat across 7 providers, 1 `lfm3`).
- Recorded 15 configured OmniRoute connections (added `nvidia` Ronaldo; 14 active, 1 unavailable `felo-web`) and updated `cline` rolling expiry to `2026-12-03` in `LEDGER.md` and `verify-ledger.mjs` V12.
- Recorded port `8080` open via `lfm3-lazy` in `AUTO:devices`.

## 2026-12-02, snapshot(2026-12-02): retire beam-free, switch lfm3

- Console free chat set fell from 10 to 9: `opencode/beam-free` deprecated upstream on 2026-12-02 and moved to Archive (Section 7).
- Rerouted compaction and `>32k` output from `opencode-college/beam-free` to `opencode-college/seaglass-alpha-free` (fallback `opencode-college/iceman-free`) across `opencode.json`, `MODEL_ROUTING.md`, `LEDGER.md`, and `verify-ledger.mjs` V5/V11.
- Switched local provider references in `sync-ledger.mjs` and `LEDGER.md` from `ornith` (`Local Ornith`) to `lfm3` (`Local LFM3`).

## 2026-12-01, snapshot(2026-12-01): +0 -0 10 changed

- Merged `snapshot/2026-11-30` into `main` and rescued `test.sh` checks from `audit/arch-btw-hardening`.
- Added deterministic `scripts/sync-ledger.mjs`, `scripts/verify-ledger.mjs` (enforcing V1-V13), and updated `test.sh` + `UPDATE.md`.
- Fixed `snapshot.json` provider sum math (`totalModels=207`), `hy4-flash-free` `openWeights: true`, empty `hostVariants` for models rejecting `reasoningEffort`, `big-pickle` archive consistency, and live `host.agents` inclusion.
- Trimmed `LEDGER.md` from 44,727 B to 13,800 B with 4 `AUTO` blocks (`inventory`, `cards`, `devices`, `stats`).
- Removed expired `hy4-flash-free` promotional priority (passed 2026-11-30), reconciled `cline` expiry (`2026-12-02` live / `2026-11-30` window), and standardized compaction on `opencode-college/beam-free` in `LEDGER.md` and `MODEL_ROUTING.md`.

## 2026-11-30, snapshot(2026-11-30): +1 -2 0 changed

- Console free chat set fell from 11 to 10. `inkling-2-small-free` and `longcat-2.5-free` both returned `ModelDeprecated` and left the CLI and catalog on 2026-11-30.
- Added `seaglass-alpha-free`: 1M text, 131k output, base ref only. It is the new 1M text route, but it has no published benchmark, no published end date, and no stated data policy.
- `nemotron-3.5-super-vl-free` takes the 1M image and scan lane from Inkling. `beam-free` takes the 131k-output lane from LongCat.
- Added the invocation contract in section 3.2: exact `provider/model` and `provider/model#variant` forms, subagent JSON, CLI shape, config shape, and prefix-only failover.
- Added the delegation policy in section 3.3: free Console first, live promotion only if it fits, fewest expected turns otherwise, one orchestrator per task, record the route.
- The Console account formerly labelled Ronaldo is now Github. The prefix and auth key stay `opencode-ronaldo`; only the label changed. `sync.mjs` now publishes `OC Github`.
- `opencode.json` compaction moved from Inkling to `opencode-college/beam-free`. `documents.md` moved from Inkling to `opencode-college/nemotron-3.5-super-vl-free`. The root harness copy was reconciled to the same ref.
- `MODEL_ROUTING.md` section 1 rewritten for Seaglass, Super VL, Beam, MiMo, and the prefix-only failover rule.
- Counts: 211 CLI refs, 114 Console refs, 41 free-priced Console refs, 96 gateway refs. Catalog: 445 advertised, 363 rows, 93 usable chat.
- Expiry: Codex moved to 2026-12-09 for both accounts. Cline expires 2026-11-30 and still returns HTTP 500 on `beam-free`.
- Hy4 flash is on its final day. The OAuth prefix served a Hy4 subagent for the config work; all three API-key prefixes returned `Free usage limit reached` at 20:44.
- Phantom and decision refs: Tidepool is listed under `opencode/` only and returns `Model unavailable`. Jev is a decision model, not a chat route.
- The five setup improvements are recorded in the run notes, not in the ledger tables.

## 2026-11-18, snapshot(2026-11-18): +0 -2 2 changed

- Console free set fell from 13 to 11. Retired `glm-5.3-flash-free` on 2026-11-18 and `minimax-m3.1-flash-free` on 2026-11-17. Both are paid-only refs now. The Console deprecated table confirms both dates.
- GLM is a phantom ref. The three API prefixes still list `glm-5.3-flash-free` and it returns `Model unavailable` on every call. `opencode/` does not list it.
- Removed GLM from the shortlist, the escalation ladder, the budget, and the privacy matrix. Moved it and MiniMax to archive with the retirement date.
- Added `inkling-2-small-free` to the shortlist as the document, image, and 1M-context route, and as second overall. It was previously archived as unmeasured.
- Inkling beats GLM on every document and vision row of Thinking Machines' head-to-head: GDP.pdf 25.2 against 15.4, OmniDocBench 94.6 against 92.3, PerceptionBench 64.7 against 49.6, ZeroBench 44.0 against 32.0, AA-LCR 83.3 against 80.0, LongBench v2 70.6 against 68.2.
- Inkling does not take the default. DeepSeek still leads DeepSWE 77.0 against 72.1, Terminal Bench Science 12.9 against 5.7, Vibe Code 87.7 against 81.6, and ComplexConstraints 50.4 against 44.5.
- Data retention is no longer a routing metric. Removed the zero-retention-first rule from policy and rewrote section 12 as a record. Training use and retention length do not demote a route.
- MiMo-V2.6-Flash now holds the only free audio and video lane, because GLM and MiniMax were the other video routes and both retired.
- Orchestrator moved from LongCat to DeepSeek. LongCat keeps the long-horizon and 262k-output class. The root default is unchanged.
- `opencode.json` edited for the first time in this ledger's history: `small_model` and `title` moved to `opencode-college/nemotron-3.5-lightning-free`, `compaction` to `opencode-college/inkling-2-small-free`. No routing role depends on the codex credential that expires 2026-11-19.
- Added a `documents` subagent on Inkling at `/home/amol/.config/opencode/agents/documents.md`. This build does not register new agents from the `agents` JSON block; Markdown files only.
- Upgrade path: OpenCode 2.2.7 to 2.3.2. OmniRoute 3.8.52 to 3.8.53 by clean npm reinstall. A first install was killed mid-write and left an incomplete tree; the clean reinstall finished with 1327 packages and npm created its own binary link. No file was hand-placed.
- Console probes: 11 of 11 live free models answered on the college prefix. GLM failed on all four prefixes.
- Gateway: 14 connections, 480 live entries, 385 catalog, 111 wired refs. Codex expiry 2026-11-19, cline 2026-11-18.
- Snapshot: `history/2026-11-18-arch-btw.snapshot.json`. Ledger mirror synced to `/LEDGER.md`.

## 2026-11-16, snapshot(2026-11-16): +2 -1 2 changed

- Console free set went from 12 to 13. Added `hy4-flash-free` and `minimax-m3.1-flash-free`. Removed `crouton-alpha-free`, which models.dev marks deprecated and the CLI rejects as unavailable.
- Hy4 flash takes the routine agentic class on a dated window, 2026-11-16 to 2026-11-30. The cap is vendor-stated as near-unlimited and has no published number. Fallback is DeepSeek.
- Hy4 flash is not the root default and not the orchestrator. DeepSeek stays the root default and LongCat stays the orchestrator. `opencode.json` was not edited.
- Added section 3.1, an escalation ladder. Start on Hy4 flash. Escalate to DeepSeek for repo-scale or terminal work, to LongCat for long-horizon automation, to GLM for video input only.
- Hy4 flash scores below DeepSeek on every hard coding benchmark: Terminal-Bench 4.0 19.2 against 42.3, ProgramBench 16.0 against 29.1, AutomationBench 52.2 against 60.5. It wins on latency, 6.7 min against 10.3, and on cost, 0.26 against 1.20 yuan per task.
- Step budget rebalanced: 15 orchestration, 20 hard agentic, 35 routine and bulk, 15 large context, 10 multimodal, 5 background.
- Added policy R12, the root default must be permanent, and R13, escalate on capability and never on price.
- Corrected `deepseek-v4.1-flash-free` release date from 2026-09-10 to 2026-10-17. Corrected `inkling-2-small-free` open weights from false to true.
- Device block corrected: user `amol`, paths under `/home/amol`, OpenCode 2.2.7.
- Console probes: 13 of 13 free refs answered. Hy4 flash answered on all four prefixes, including a retry on `opencode-ronaldo/`.
- Gateway: 14 connections, 444 live entries, 378 catalog, 112 wired refs. Cline expiry moved to 2026-11-16.
- CLI lists `hy4-flash-free` once under `opencode/` while the Console catalog carries it under all four accounts. Trust the catalog plus a probe for that ref.
- Snapshot: `history/2026-11-16-arch-btw.snapshot.json`. Ledger mirror synced to `/LEDGER.md`.

## 2026-11-09, snapshot(2026-11-09): +4 -0 1 changed

- Console free set grew from 8 to 12. Added `longcat-2.5-free`, `crouton-alpha-free`, `iceman-free`, `inkling-2-small-free`.
- LongCat 2.5 enters the shortlist for orchestration and long-horizon automation. Cap is 100 requests/day, shared across all four Console prefixes. Every LongCat probe returned `Free usage limit reached`.
- DeepSeek and GLM remain the permanent subagent models. LongCat trails DeepSeek on DeepSWE, 64.6 against 74.2, and SkillsBench, 63.3 against 69.8. It leads AutomationBench, 65.1 against 54.8.
- Crouton, Iceman, and Inkling are archived unmeasured. All three answered a live probe.
- Big Pickle policy changed from not stated to may improve the model during the free period.
- Gateway: 14 connections, 444 live entries, 378 catalog, 96 wired. Codex expiry moved to 2026-11-19. Cline expires 2026-11-09.
- OpenCode 2.2.6. CLI 217 refs. 11 of 12 free Console models answered. LongCat is quota-blocked.
- `orchestrator` agent added to `opencode.json` for `opencode-college/longcat-2.5-free`. The running service predates the edit; a restart activates it.
- Snapshot: `history/2026-11-09-arch-btw.snapshot.json`. Ledger mirror synced to `/LEDGER.md`.

## 2026-11-05, routing(ledger): orchestrator-selected variants, qwen title

- Reasoning variants removed from the routing and share tables. The orchestrator picks `#low`, `#high`, or `#max` per task, and table entries name the base model only.
- Bulk edit class now routes to `opencode-college/deepseek-v4.1-flash-free`. Flint 40B is banned.
- `opencode.json` policy recorded: root `opencode/deepseek-v4.1-flash-free`, small model and compaction `omni-codex/codex/gpt-5.6-luna`, title `omni-groq/groq/qwen/qwen3.8-27b`.
- Ledger mirrors synced to `/LEDGER.md` and `/sdcard/Backup/OPD2403/Tweaks/`.

## 2026-10-30, snapshot(2026-10-30): +1 -1 2 changed

- Console free set corrected. `opencode/big-pickle` is free again and replaces `opencode/nemotron-3-ultra-free`, which is absent from the catalog. Set stays at 8.
- Routing order flipped. Console API keys first, Console OAuth second, OmniRoute gateway last. The gateway is now the relief valve, not the default.
- Gateway inventory refreshed. 14 connections, 13 active, 1 unavailable. 7 providers expose models. The three `opencode-zen` connections are gone. `duckduckgo-web` is active but exposes no wired models.
- Counts: OpenCode 2.2.2, CLI 218 refs, `/v1/models` 494 entries, catalog 394 entries, 113 gateway refs wired.
- Expiries: `cline` 2026-10-30, both `codex` accounts 2026-11-08.
- All 8 free Console models probed on 2026-10-30. All answered. Gateway `gpt-5.6-terra` and `gpt-5.6-luna` also answered.
- Ledger and instruction mirrors synced to `/sdcard/Backup/OPD2403/Tweaks/`.
- Repo file modes normalized to 0644.

## 2026-10-28, routing(console): dual-stream architecture, OAuth and API key split verified

- Restored native `opencode` provider alongside custom Console account providers in `fm-models`.
- Verified multi-stream quota independence: Console College processed 536 steps today at $0.00 (171 on OAuth user seat, 365 on Console API key).
- User starts sessions and invokes orchestrator via OAuth (`opencode/*`, switched via `/connectors`).
- Orchestrator executes subagents, background tasks, and code edits via API key streams (`opencode-college/`, `opencode-personal/`, `opencode-ronaldo/`).

## 2026-10-27, fix(ledger): Console free count corrected to 8

- Removed stale `opencode/big-pickle` from the Console inventory. It left the free list on 2026-10-23.
- Console free models: 8 distinct. Console free refs: 32, from 8 models across 4 prefixes.
- `snapshot.json` already recorded 8. The narrative now matches it.

## 2026-10-27, fix(gateway): AI Horde works anonymously

- AI Horde is not broken. `aihorde/google/gemma-4-31b` answered HTTP 200 in 4 s with no key.
- Only the `horde/` alias demands a key, and it returns 401. The `aihorde/` prefix uses the anonymous tier.
- No AI Horde key exists in either env file, in either `storage.sqlite`, or in the connection record. The connection is `auth_type=no-auth`.
- Counts corrected: usable gateway providers 7 to 8, working connections 5 to 6, broken 2 to 1.
- Not promoted to the shortlist. The shared queue is slower than DuckDuckGo for background work.

## 2026-10-27, routing(console): three accounts, no keys in config, expiry clarified

- `opencode.json` carries no key material. All seven `apiKey` entries removed and every route re-tested.
- Default model moved from the anonymous `opencode/` prefix to `opencode-college/deepseek-v4.1-flash-free`.
- Routing now uses the three authenticated Console accounts. Anonymous `opencode/` is fallback only.
- Section 6 rewritten. "Promo" replaced with uncapped domains plus credential expiry dates. Expiry is a token date, not a promotion.
- `gpt-6.1-terra` recorded as listed but unusable. Cline returns 402 Insufficient credits on every variant. Codex does not carry it.
- AI Horde status corrected: no key exists in any env file or in the connection record.
- `opencode-zen` x3 recorded as orphaned. The API cannot find them, the CLI cannot remove them, and auto-routing is disabled, so no request can reach them.
- Verified after the change: Codex, College, and Mistral all answered with no `apiKey` in config.

## 2026-10-27, docs(providers): add gateway domain and verified inventory

- Ledger now covers two quota domains. OpenCode Console, capped per account. OmniRoute gateway, capped per upstream.
- Gateway inventoried live. 17 connections configured, 14 providers expose models, 5 catalog-only providers, 1850 model entries.
- Verified working: codex (2 accounts), openrouter, mistral, duckduckgo-web. Partial: cline, gemini, groq.
- Inert: opencode-zen x3. Valid auth, no models, no default model, nothing routes to them.
- Four Console prefixes probed live and all answered. `opencode-ronaldo` is valid, not a stale entry.
- Promo mode enabled. Codex OAuth window ends 2026-10-29. Revert target is deepseek-v4.1-flash-free#max.
- Shortlist extended to eight entries across two domains. Codex becomes the uncapped default for hard work.
- Found: gateway `opencode-zen` returns 404 while native Console routes work. Same accounts, different transport.
- Found: Groq rejects the agent prompt with 413 inside OpenCode. Gateway-only use.
- Found: the Console API rejects direct credential use with 403, so quota is unreadable outside OpenCode.
- Corrected: the `omni-codex` key in `opencode.json` is an `{env:...}` reference, not an invalid literal key.

## 2026-10-27, docs(routing): rank by steps, split shortlist from archive

- Policy shift. The metric is now requests, not price. Every free model costs zero tokens, so the 200-per-day Console cap makes steps the scarce resource.
- Shortlist cut to six models, one per task class: deepseek-v4.1#max, flint-40b#medium, beam#high, glm-5.3, nemotron-3.5-super-vl#high, mimo-v2.6.
- Archive section added. `big-pickle` restored with a stated reason, no longer silently purged. `nemotron-3.5-lightning-free` and `nemotron-3-ultra-free` moved there as dominated.
- New section 3. The same model is reachable from four Console prefixes, so the cap is per account and failover preserves the model instead of downgrading it.
- New section 4. Daily step budget by share, 60/25/10/5.
- New section 5. Promo mode with a declared state table and a mandatory expiry date.
- Counts corrected: 217 refs, 10 prefixes, 9 free models, 33 free refs. Prior ledger claimed 458 models, 2 providers, 8 free.
- Recorded tool-versus-CLI delta, 213 against 217. The tool omits three free refs. CLI is authoritative for routing.
- No probe run this revision. Reachability still dates from 2026-10-23.

## 2026-10-23, docs(orchestration): designate DeepSeek V4.1 Flash as Primary Orchestrator

- Free set: 8 entries.
- Positioned opencode/deepseek-v4.1-flash-free as primary high-level orchestrator based on DeepSWE v1.1 (77.0) and Apex Bench (72.1) performance; delegates execution to subagents.
- Purged opencode/big-pickle completely from ledger inventory, cards, and snapshot.
- flint-40b-free designated for surgical atomic edits; removed from general multi-file fallback chain.
- Removed unverified personal quota and device telemetry notes.

## 2026-10-23, run 2026-10-23-arch-btw

- First run on arch-btw, Arch Linux ARM64 chroot, OpenCode 2.1.3. +1 -32. Added opencode/flint-40b-free.
- Free set rebuilt: 32 routes left because their providers are not configured on this device. opencode/minimax-m3.1-flash-free also left the Console free list and Console models table.
- Catalog 458 models, 2 providers: opencode 9 (9 free), omniroute local gateway 449 (0 proven free, empty cost arrays, recorded unmeasured).
- Changed: deepseek-v4.1-flash-free reasoning options gained a toggle; nemotron-3-ultra-free and nemotron-3.5-lightning-free knowledge cutoffs read 2025-09 in models.dev.
- Sources re-checked: Console models, Console Go, Models docs, models.dev. Device prose replaced. Windows device block retired as unverified.
- Ledger reset to current facts only. Top 3 picks, drift, privacy, ranking policy, devices, and narrative rewritten from the nine-model free set.
- Subagent picks use MiMo, Flint, and Nemotron Lightning. DeepSeek is manual use only.
- Snapshot: history/2026-10-23-arch-btw.snapshot.json. models.dev sha256 470452beddc8610ffb429fc14a0332e500bb9a6e1662075d6fee7bbe919cd690.

## 2026-10-19, user preference override, no new snapshot

- R7 added to the ranking policy. Exclude Nemotron chat and reasoning routes from picks. User judgement: quality ranks below other free routes.
- Exception kept: opencode/nemotron-3.5-super-vl-free stays eligible for vision work.
- Exception kept: openrouter/nvidia/nemotron-3.5-content-safety:free stays eligible as a classifier.
- Picks changed. 1.2 long-context: Ultra replaced by MiniMax M3.1 Flash and LongCat. 1.4 subagents: Lightning replaced by MiMo. 1.5 review: Ultra replaced by Inkling and MiniMax.
- Agent config example changed from Ultra to glm-5.3-flash-free.
- Card notes added to opencode/nemotron-3.5-lightning-free and opencode/nemotron-3-ultra-free.
- Inventory, stats, and privacy sections unchanged. No catalog change.

## 2026-10-19, run 2026-10-19-laptop-f7fu0ssn

- +3 -1. Added opencode/minimax-m3.1-flash-free, opencode-go/minimax-m3.1-flash-free, openrouter/minimax/minimax-m3.1-flash:free. Removed opencode/space-bunny-free.
- Free total 40. Catalog 488. OpenCode 2.0.32. Provider display name changed to Github / OpenCode.
- Reveal: you report Space Bunny as MiniMax M3.1 Flash. Docs list MiniMax M3.1 Flash Free with zero retention and drop Space Bunny. Mapping recorded as reported, not officially confirmed.
- Go privacy table, checked today: MiniMax M3.1 Flash Free, not used for training, 0 days retention.
- Snapshot: history/2026-10-19-laptop-f7fu0ssn.snapshot.json. models.dev sha256 f6548e9a8644538a883c988fcfc981a1bb8ecf42d444e15d66228de3e3c4b52b.

## 2026-10-17, run 2026-10-17-laptop-f7fu0ssn

- Baseline. Catalog: 489 models, 5 providers. Free: 38 entries, opencode 10, openrouter 23, groq 3, opencode-go 2.
- Files: LEDGER.md, UPDATE.md, README.md, snapshot.json, history/2026-10-17-laptop-f7fu0ssn.snapshot.json.
- Drift seeded: ll-alpha-free, exo-free, mimo-v2.5-free, muse-spark-1.3-contributor-free, jev-1.13-free are documented free offers absent from this device catalog.
- Sources: opencode.ai/v2/docs pages console/models, console/go, models, agents, commands. models.dev/api.json. Local host probes.
