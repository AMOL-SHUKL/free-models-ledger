# Free Models Ledger

Routing table for zero-price model access on this device. Two quota domains exist: OpenCode Console, capped per account, and the OmniRoute gateway, capped per upstream. The unit of cost is one request, not one token.

**State 2026-11-30. OpenCode 2.4.3, gateway 3.8.54. 3 routed Console accounts, 10 Console free chat models. DeepSeek V4.1 Flash Free is the root default, the orchestrator, and the top free model. Seaglass Alpha Free owns 1M text. Nemotron 3.5 Super VL owns 1M vision. Inkling 2 Small Free and LongCat 2.5 Free were retired. Hy4 flash closes today, 2026-11-30. Data retention is recorded, never ranked. No key material in `opencode.json`.**

Sections: 1 Metric, 2 Domains, 3 Shortlist, 4 Gateway, 5 Budget, 6 Uncapped and expiry, 7 Archive, 8 Console inventory, 9 Cards, 10 Devices, 11 Drift, 12 Privacy, 13 Policy, 14 Provenance, 15 Stats.

An agent that only needs to route work reads sections 2, 3, and 6. Stop there.

## 1. The metric

One request is one agent step. A turn that reads, edits, and stops costs one step. A repair loop costs another.

Measured 2026-11-30 with `opencode stats`: 155 prompts, 7.5k steps, 50 sessions, 196 subagents, 12 active days. That is about 48 steps per prompt.

Three consequences drive the picks.

- A model that finishes in 20 steps beats one that finishes in 60, at equal quality.
- Delegation is not free. A subagent spends its own steps from the same domain.
- A published benchmark is a proxy. A measured step count replaces it.

Rule: pick the model with the fewest expected steps, in the cheapest domain that can run it. Quality is a gate, not a tiebreak. A failed task costs more than a slow one.

Data retention is not a metric. A model is never demoted for training use, retention length, or hosting country. Policy is recorded in section 12 so a human can decide, not so the router can filter.

## 2. Domains

A domain is a quota bucket with its own auth. Steps in one domain do not drain another.

| Domain | Ref prefix | Auth | Cap | State | Order |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Console College | `opencode-college/` | API key (`auth.json`) | high throughput | primary orchestrator | 1 |
| Console Personal | `opencode-personal/` | API key (`auth.json`) | high throughput | failover 1 | 1 |
| Console Github (id `opencode-ronaldo`, old label Ronaldo) | `opencode-ronaldo/` | API key (`auth.json`) | high throughput | failover 2 | 1 |
| OpenCode OAuth | `opencode/` | OAuth (`/connectors`) | ~200 steps/seat | user entry, fallback | 2 |
| Gateway Codex | `omni-codex/` | OAuth, 2 accounts | plan quota, expires 2026-12-09 | verified | 3 |
| Gateway OpenRouter | `omni-openrouter/` | API key | free-tier rate limits | verified | 3 |
| Gateway Mistral | `omni-mistral/` | API key | free tier | verified | 3 |
| Gateway Cline | `omni-cline/` | OAuth | plan quota, expires 2026-11-30 | partial | 3 |
| Gateway Gemini | `omni-gemini/` | API key | free tier, gemma only | partial | 3 |
| Gateway Groq | `omni-groq/` | API key | free tier, rejects agent prompt | partial | 3 |
| Local | `ornith/` | dummy key | none, server closed | offline | - |

Inkling 2 Small Free and LongCat 2.5 Free are retired. Both return `ModelDeprecated` and are absent from the CLI and the catalog. The LongCat 100/day cap retired with the model. A `Free usage limit reached` answer on a live Console model is an account-level throttle that resets on the provider schedule; rotating prefixes may reach a fresh account, but a model-level cap shared across prefixes does not.

Hy4 flash Free is not a separate domain. It shares the Console auth and resolves on all four prefixes. Its cap is vendor-stated as near-unlimited, with no published number, and the window closes 2026-11-30. Treat it as a promotional route for its final day, never as a permanent default. Seaglass Alpha Free is also promotional: 1M text input, no benchmark, unknown end date. Do not make either one the root default.

The three Console accounts provide the routed OpenCode surface. The API key streams (`opencode-college/`, `opencode-personal/`, `opencode-ronaldo/`) serve automated agent execution first. The OAuth stream (`opencode/`) serves user interactive sessions second. The gateway (`omni-*`) is last. DeepSeek orchestrates from the Console API-key stream. Seaglass takes text above 200k, Super VL takes images above 200k, and Lightning takes background scans. Subagents stay on Console free models.

Verified 2026-10-28: OAuth user seats and Console API keys drain separate quota buckets in the same workspace. Console College logged 536 steps in one day at zero cost (171 via OAuth user, 365 via API key). The Console account rename on 2026-11-30 changed only the label: the third account is now Github, the key id stays `opencode-ronaldo`.

The gateway is the last resort. Spend a gateway step only when both Console streams are throttled or the class needs a gateway-only model. Exception: hard agentic work escalates to Codex terra. No `apiKey` is stored in `opencode.json`. The gateway does not enforce auth on chat completions, only on the models endpoint.

## 3. Shortlist

Eight entries. Each wins one task class in one domain. The Invoke column is the exact ref to pass to a tool or the CLI. Anything absent is archive.

| Class | Invoke exactly | Domain | Why it wins | Fallback, same model |
| :--- | :--- | :--- | :--- | :--- |
| Root default, hard agentic | `opencode-college/deepseek-v4.1-flash-free` | Console API | Highest free AA Index, 32.6. DeepSWE 77.0, Terminal Bench Science 12.9, Vibe Code 87.7, ComplexConstraints 50.4, all best in class | `opencode-personal/deepseek-v4.1-flash-free`, `opencode-ronaldo/deepseek-v4.1-flash-free`, then `omni-codex/codex/gpt-5.6-terra` |
| 1M text, compaction, long documents | `opencode-college/seaglass-alpha-free` | Console API | 1,048,576 in, 131,072 out, text only. New free 1M text route. No published benchmark | `opencode-college/beam-free` |
| Vision, images to 1M | `opencode-college/nemotron-3.5-super-vl-free` | Console API | 1M input with images, 131k output, open weights. Base ref only | `opencode-college/hy4-flash-free` while live today; `opencode-college/mimo-v2.6-flash-free` below 200k after that |
| Video and audio input | `opencode-college/mimo-v2.6-flash-free` | Console API | Only free route with audio input, and the only one with video after the GLM and MiniMax retirements | none |
| Long single reply, up to 131k out | `opencode-college/beam-free` | Console API | 131,072 output tokens. Text only. Base ref only | `opencode-college/iceman-free` |
| Bulk one-pass, cheapest step | `opencode-college/hy4-flash-free` | Console API | 0.26 yuan per task against DeepSeek 1.20. Median 6.7 min against 10.3. Ends 2026-11-30 | `opencode-college/deepseek-v4.1-flash-free` |
| Background scans, classification, titles | `opencode-college/nemotron-3.5-lightning-free` | Console API | 1 to 2 s, 262k output, no effort tiers | `opencode-college/flint-40b-free` |
| PDF input | `omni-codex/codex/gpt-5.6-luna` | gateway | Only route with pdf input | `omni-codex/codex/gpt-5.6-terra` |

DeepSeek holds the default because it is permanent, measured, and leads every hard coding and instruction-following row. It is not promoted on a date and it does not depend on a window.

Seaglass is new, stealth, and unmeasured. It takes the 1M text lane that Inkling held, but it has no public benchmark and no stated end date. Use it for context and compaction, not for a task that must pass a hard test loop, until section 14 records a measured run.

The retirement split: Inkling held documents, scans, charts, still images, and 1M context. Seaglass takes the text and long-document part. Super VL takes images and scans. LongCat held long output and long-horizon automation. Beam takes replies above 32k output, and DeepSeek takes orchestration. MiMo keeps video and audio.

Hy4 closes today. Tomorrow the bulk share returns to DeepSeek and the entry leaves the table. No rule depends on the promotion.

The Codex PDF route is unverified on 2026-11-30. The CLI probe exits 0 with empty stdout. Run one real attachment call before relying on it; otherwise treat PDF as unsupported.

### 3.1 Escalation ladder

The orchestrator starts every task on DeepSeek and moves on evidence, not on feel. The ladder is ordered by what each model provably wins.

1. Stay on `opencode-college/deepseek-v4.1-flash-free` for repo-scale edits, terminal work, test loops, instruction-heavy tasks, and orchestration.
2. Move to `opencode-college/seaglass-alpha-free` for text above 200k, compaction, and long documents. Append no variant; it rejects `reasoningEffort`.
3. Move to `opencode-college/nemotron-3.5-super-vl-free` for images, scans, screenshots, and charts that need 1M context. Append no variant.
4. Move to `opencode-college/beam-free` when one text reply must exceed 32k output. It carries 131k output. Append no variant.
5. Move to `opencode-college/hy4-flash-free` for cheap one-pass bulk work on its final day. It trails DeepSeek on every hard coding benchmark, so never send it a task that must pass a test loop.
6. Move to `opencode-college/mimo-v2.6-flash-free` for audio or video input. No other free route carries either.
7. Move to `omni-codex/codex/gpt-5.6-luna` only for a PDF attachment that the Console routes cannot read.
8. Never escalate for cost. Every Console free route costs zero on request count. Escalate for capability, modality, or context only.
9. Never escalate or demote on data policy. Retention and training use do not enter the ladder.

Cross-vendor benchmark tables are not comparable. Use a vendor table to rank within that table, never across two.

Selection order: fewest expected steps, then cheapest domain, then lowest variance. Data policy is not a tiebreak.

Do not add a ninth entry without a measured class the eight cannot serve.

### 3.2 Invocation contract

A routing ref has the form `provider/model` or `provider/model#variant`. Never write a bare model id in a tool call. The prefix selects the quota bucket; the model id selects the model.

Tested variant syntax on 2026-11-30:

| Ref | `#high` | Note |
| :--- | :--- | :--- |
| `opencode-college/deepseek-v4.1-flash-free` | works | Listed: `#low`, `#max` |
| `opencode-college/hy4-flash-free` | works | Listed: `#none`; ends today |
| `opencode-college/flint-40b-free` | works | Listed: `#low`, `#medium`, `#xhigh`, `#max` |
| `opencode-college/seaglass-alpha-free` | rejects | Use the base ref |
| `opencode-college/nemotron-3.5-super-vl-free` | rejects | Use the base ref, despite listed tiers |
| `opencode-college/beam-free` | rejects | Use the base ref |

Subagent call, exact shape:

```json
{
  "agent": "general",
  "description": "short label",
  "prompt": "task with the acceptance check",
  "model": "opencode-college/deepseek-v4.1-flash-free"
}
```

CLI call, exact shape:

```sh
opencode run -m opencode-college/deepseek-v4.1-flash-free "task with the acceptance check"
```

Config binding, exact shape:

```json
{ "model": "opencode-college/deepseek-v4.1-flash-free" }
```

Rules:

- Keep the model id and change only the prefix on failover: `opencode-college/` to `opencode-personal/` to `opencode-ronaldo/` to `opencode/`. A prefix change is a fresh quota bucket; a model change is a capability decision.
- On `Free usage limit reached`, rotate the prefix once. If every prefix answers the same, stop and wait or switch model. Do not retry a throttled prefix in a loop.
- On `Model unavailable` or `ModelDeprecated`, the ref is dead. Do not try the same id on another prefix.
- On `unsupported_parameter: reasoningEffort`, drop the `#variant` and retry the base ref once. Record the pair in `/.agents/state/learnings.md`.
- Prefer the Console API-key prefixes for automated work. Use `opencode/` for interactive sessions and as the last Console fallback.
- Use the gateway only when no Console route has the modality or both Console streams are throttled.

### 3.3 Delegation policy

The orchestrator decides the route and records it. Delegation is a cost, not a free parallel.

1. Delegate to a free Console model first. If a live promotion fits the class, prefer it: Hy4 flash for bulk until 2026-11-30.
2. If no promotion fits, choose the listed model with the fewest expected turns and tool calls for the class. Section 3 is the default answer; do not search for a new model.
3. Keep subagents on DeepSeek unless the task needs a modality, more than 32k output, or more than 200k input.
4. Use one orchestrator per task. Never nest subagents unless the parent cannot see the files the child needs.
5. Give each subagent one file list, one target, and one gate command. An open-ended subagent spends steps without a stopping rule.
6. On throttle, fail over the prefix before changing the model. On capability failure, change the model and keep the prefix.
7. Record the chosen ref and the reason in one line in the task note. A route that is not recorded cannot be audited.

## 4. Gateway providers

Two sets exist. Fourteen connections are configured. Seven providers expose models. The sets overlap but do not match.

### 4.1 Configured connections, 14

| Connection | Auth | State | Evidence |
| :--- | :--- | :--- | :--- |
| `codex` ronaldoamol.9699 | OAuth | working | `codex/gpt-5.6-terra` OK, 4 s. Expires 2026-12-09 |
| `codex` amolshukla.bcr21221 | OAuth | working | Second account, same window. Expires 2026-12-09 |
| `openrouter` GitHub | API key | working | 60 catalog entries, 14 refs wired |
| `mistral` Mistral | API key | working | 55 entries, 24 refs wired |
| `aihorde` AI Horde | none | working | 182 entries, 17 refs wired, anonymous queue |
| `cline` ronaldoamol.9699 | OAuth | partial | 11 refs wired. `beam-free` still returns 500. Credential expires 2026-11-30 |
| `gemini` main | API key | partial | 42 entries, 21 refs wired. Gemma models work, branded models 404 |
| `groq` main | API key | partial | 15 entries, 8 refs wired. OpenCode gets 413, prompt too large |
| `duckduckgo-web` | none | active | No wired models. `omni-ddg` absent from CLI |
| `cloudflare-playground` | none | active | No wired models. Needs Playwright and Chromium |
| `theoldllm` | none | active | No wired models |
| `chipotle` | none | active | No wired models |
| `uncloseai` | none | active | No wired models |
| `felo-web` | none | unavailable | Connection disabled |

### 4.2 Catalog-only providers

None observed. `/v1/models` exposes 445 entries across the same seven providers. The catalog exposes 363 entries. No provider appears in the catalog without a connection.

### 4.3 Gateway notes

- `duckduckgo-web` is active but exposes no wired models. The `omni-ddg` prefix is absent from `opencode models`. Do not route there.
- `gpt-6.1-terra` is not listed on the gateway now. Codex carries `gpt-5.6-terra`, `gpt-5.6-luna`, and `gpt-6-luna`.
- `cline` returns 500 on some models and 402 on paid ones. Its credential expired 2026-11-16. Treat it as dead until re-auth.
- `aihorde` works anonymously through the `aihorde/` prefix. The `horde/` alias requires a key. An account key would raise queue priority, not add models.
- `groq` works at the gateway and fails inside OpenCode. The agent system prompt exceeds the model limit. Do not route agent sessions there.
- `gemini` serves gemma models only. `gemma-4-31b-it` is confirmed working.
- The gateway does not enforce auth on chat completions. It does on `/v1/models`. No `apiKey` is stored in `opencode.json`, and provider routes still work.
- Codex account priority is 1 for ronaldoamol and 2 for amolshukla. The second drains only after the first throttles.
- `providers test-all` on 2026-11-09: 4 API-key connections valid, 8 OAuth or no-auth connections skipped, 2 inactive or unavailable.
- The gateway reports 445 model entries. The catalog reports 363. OpenCode wires 96 gateway refs and 114 Console refs. Entry count is not availability.
- No free model is served by the gateway. Every free route is on Console or OAuth.

## 5. Step budget

Console steps are the scarce resource. Spend Console API keys first, then OAuth, then the gateway.

| Share | Steps | Class | Ref |
| :--- | ---: | :--- | :--- |
| 35% | 70 | hard agentic, orchestration, review | deepseek |
| 20% | 40 | 1M text, long documents, compaction | seaglass |
| 15% | 30 | routine agentic and bulk edits | hy4 flash, then deepseek |
| 10% | 20 | long output and cross-family review | beam |
| 10% | 20 | background scans | lightning |
| 5% | 10 | video and audio input | mimo |
| 5% | 10 | vision and 1M images | super vl |

Rules:

- Try the Console API key first. Move to OAuth when the API keys throttle. Use the gateway when both Console streams fail or the class needs a gateway-only model.
- Start every task that must pass on DeepSeek. It carries the largest share.
- Send text above 200k to Seaglass and images above 200k to Super VL before spending a DeepSeek step on them.
- On 2026-11-30 the Hy4 flash share returns to DeepSeek. No rule depends on the promotion staying live.
- Rotate Console prefixes on throttle, not on model quality. No live free model has a cap shared across prefixes.
- Subagents run DeepSeek, Seaglass, or Super VL. Do not give a subagent a promotion-only model unless the parent repeats the expiry date.
- Keep 20% of the Console budget for the last quarter of the day.
- Use one orchestrator per task. Nested subagents multiply steps in one domain.

## 6. Promotions, uncapped domains and expiry

A domain outside the 200/day cap changes the ranking for the classes it covers. Today that is the gateway: Codex plan quota, OpenRouter free tier, Mistral free tier.

A promotion is not an uncapped domain. It has a start, an end, a cap, and a fallback. Two windows are live on 2026-11-30.

| Window | Ref | Start | End | Cap | State |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Hy4 flash free | `opencode-college/hy4-flash-free` and all four Console prefixes | 2026-11-16 | 2026-11-30 | near-unlimited, no published number | live on its final day; answered 2026-11-30 in 4 s |
| Seaglass Alpha free | `opencode-college/seaglass-alpha-free` and all four Console prefixes | 2026-11-26 | not published | not published | live; answered 2026-11-30 in 20 s |

Closed windows: LongCat 2.5 Free and Inkling 2 Small Free retired 2026-11-30. GLM-5.3-Flash Free retired 2026-11-18. MiniMax M3.1 Flash Free retired 2026-11-17. Crouton Alpha Free retired 2026-11-09. None returns.

Rules:

- Hy4 flash takes cheap bulk work for one more day. It does not take the root default. A default that expires is a stale config.
- Seaglass takes text above 200k and compaction. It rejects `reasoningEffort`; use the base ref. Do not send it a hard coding gate until a measured run exists.
- On 2026-11-30, remove Hy4 flash from the shortlist. DeepSeek absorbs the bulk share.
- On `Free usage limit reached`, rotate the prefix once, then wait or switch model. A per-account throttle resets on the provider schedule.
- The Hy4 flash cap is described as near-unlimited, not numeric. Never plan a batch on the assumption that it cannot throttle.
- The Seaglass reset boundary and end date are not published. Recheck with a one-line probe at the start of each session; until it answers, treat the route as unavailable.
- A promotion never blocks a session. The root default stays DeepSeek.

Expiry is not a promotion. It is the date the stored credential stops working. `omniroute providers status` reports it per connection.

| Connection | Expires | Effect on expiry |
| :--- | :--- | :--- |
| `codex` ronaldoamol.9699 | 2026-12-09 | Route fails until re-auth |
| `codex` amolshukla.bcr21221 | 2026-12-09 | Second account, same date |
| `cline` ronaldoamol.9699 | 2026-11-30 | Expires today. `beam-free` already returns 500 |

Rules:

- In an uncapped domain rank by capability, not steps.
- Keep specialists for pdf, audio, and 1M vision. Codex covers pdf only.
- Record an expiry date for every connection that has one. A lapsed credential looks like a 500 or a timeout.
- On expiry, fall through to section 3. Never leave a dead route as default.
- Re-auth is a user action. The ledger only records the date.
- Keep the small model, title, and compaction off any expiring gateway credential.

## 7. Archive, do not route

| Ref or connection | Why excluded |
| :--- | :--- |
| `opencode/glm-5.3-flash-free` | Retired 2026-11-18. Absent from the CLI, catalog, and all four prefixes. Video lane passed to MiMo |
| `opencode/inkling-2-small-free` | Retired 2026-11-30. `ModelDeprecated`. 1M text lane passed to Seaglass; image lane to Super VL |
| `opencode/longcat-2.5-free` | Retired 2026-11-30. `ModelDeprecated`. 100/day cap retired with it. Long output lane passed to Beam |
| `opencode/tidepool-alpha-free` | Listed under `opencode/` only. Returns `Model unavailable`. Phantom ref |
| `opencode/minimax-m3.1-flash-free` | Retired 2026-11-17. Absent from the CLI and the catalog |
| `opencode/crouton-alpha-free` | Retired 2026-11-09. models.dev marks it deprecated |
| `opencode/big-pickle` | Free, but text only, closed weights, no unique modality. Dominated by DeepSeek |
| `opencode/nemotron-3-ultra-free` | Absent from the Console free catalog on 2026-11-09 |
| `opencode/longcat-2.5-preview-free` | Retired preview. Replaced by `longcat-2.5-free` on 2026-11-02 |
| `opencode/*` paid refs | 73 non-free refs. No place in a free ledger |
| `omni-groq/*` | Prompt size rejected inside OpenCode. Gateway-only use |
| `omni-gemini/gemini-*` | Branded models 404. Gemma models remain usable |
| `omni-cline/cline/reflection/beam-free` | HTTP 500 at the provider |
| `omni-cline/*` paid refs | 402 Insufficient credits |
| `duckduckgo-web` | Active connection, no wired models |
| `cloudflare-playground`, `theoldllm`, `chipotle`, `uncloseai` | Active connections, no wired models |
| `felo-web` | Unavailable |
| `ornith/ornith-1.5-9b` | Configured local route, server on 8080 is closed |
| `aihorde/*` | Works anonymously, but the shared queue is slower than Console for background work |

The Console list turned over sharply in November. Five free models retired in thirteen days: Crouton, MiniMax M3.1, GLM-5.3-Flash, Inkling 2 Small, and LongCat 2.5. Ten free chat models remain, plus one decision model.

A model leaves archive only with a measured step count that beats a listed pick. Record it in section 14.

## 8. Console inventory

<!-- BEGIN AUTO:inventory -->
| Ref | Ctx | Out | Input | Tools | Variants | Released | Knowledge | Canonical |
| :--- | ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| opencode/beam-free | 1,048,576 | 131,072 | text | yes | low, medium, high, xhigh, max | 2026-10-05 | 2026-06-30 | reflection/beam-1.0-501b-a23b |
| opencode/big-pickle | 200,000 | 32,000 | text | yes | - | 2025-10-17 | 2025-01 | none |
| opencode/deepseek-v4.1-flash-free | 200,000 | 32,000 | text, image | yes | low, high, max | 2026-10-17 | 2025-05 | deepseek/deepseek-v4.1-flash-1017 |
| opencode/flint-40b-free | 262,144 | 65,536 | text | yes | low, medium, high, xhigh, max | 2026-10-21 | 2026-06 | recursive/flint |
| opencode/hy4-flash-free | 1,048,576 | 65,536 | text, image | yes | none, high | 2026-11-16 | - | tencent/hy4-flash |
| opencode/iceman-free | 262,144 | 131,072 | text | yes | - | 2026-11-06 | - | none |
| opencode/mimo-v2.6-flash-free | 200,000 | 32,000 | text, image, audio, video | yes | - | 2026-09-22 | - | xiaomi/mimo-v2.6-flash |
| opencode/nemotron-3.5-lightning-free | 262,144 | 262,144 | text | yes | - | 2026-08-11 | 2025-09 | nvidia/nemotron-3.5-lightning |
| opencode/nemotron-3.5-super-vl-free | 1,048,576 | 131,072 | text, image | yes | none, minimal, low, medium, high, xhigh | 2026-10-15 | - | nvidia/nemotron-3.5-super-vl-120b-a12b |
| opencode/seaglass-alpha-free | 1,048,576 | 131,072 | text | yes | minimal, low, medium, high, xhigh, max | 2026-11-26 | - | none |
<!-- END AUTO:inventory -->

Each free chat model is also reachable under `opencode-college/`, `opencode-personal/`, and `opencode-ronaldo/`. Those 30 duplicate refs add no distinct model. They add quota buckets. The Hy4 flash cap is shared across them.

`opencode/` carries 11 free refs, including the Tidepool phantom. It does not list Jev, the decision model. The three API prefixes carry 10 free chat refs each plus `jev-1.13-free`, which serves a decision endpoint and is not a chat route.

Tidepool is a phantom ref. It is listed under `opencode/` only and returns `Model unavailable`. Do not count it. Probe before routing any retired-looking ref.

`jev-1.13-free` is a System One decision model, 64k context, not a chat or subagent route. Do not put it in the shortlist.

## 9. Cards

<!-- BEGIN AUTO:cards -->
### opencode/deepseek-v4.1-flash-free
- Invoke: `opencode-college/deepseek-v4.1-flash-free`, or `#low`, `#high`, `#max`.
- Name: DeepSeek V4.1 Flash Free. Status: active. Released: 2026-10-17. Knowledge cutoff: 2025-05.
- Description: October 17 update of DeepSeek V4.1 Flash with improved reasoning, coding, agentic tasks, and visual understanding
- Context: 200,000 in, 32,000 out. Input text, image. 552B total, 16B active.
- Reasoning: yes, effort low, high, max. Tools: yes. Structured output: yes. Open weights: yes.
- Policy: zero-retention. Prompts and responses are not used for training. Recorded, not ranked.
- Route: Root default, orchestrator, and the hard agentic escalation step. Keep context tight.
- Benchmark: AA Index 32.6, the highest free score. DeepSWE 77.0, Terminal Bench Science 12.9, Vibe Code 87.7, ComplexConstraints 50.4, SWEBench Pro 89.7, AA-Briefcase 1570, GDPVal 1746, Tax Agent 44.4. Highest task satisfaction in Tencent's 259-task blind test, 3.09 of 4.
- Weakness: non-hallucination rate 35.9, the lowest of the contenders. Verify factual claims on document work and move that work to Super VL or Seaglass.

### opencode/hy4-flash-free
- Invoke: `opencode-college/hy4-flash-free`, or `#high`. Ends 2026-11-30.
- Name: Hy4 flash Free. Status: active. Promotional window to 2026-11-30. Released: 2026-11-16.
- Description: Tencent's lower-cost Hy4 tier for everyday agent and productivity tasks, with image understanding and a 1M-token context window.
- Context: 1,048,576 in, 65,536 out. Input text, image.
- Reasoning: yes, effort none, high. Tools: yes. Structured output: not stated. Open weights: no.
- Policy: zero-retention during the free window. Recorded, not ranked.
- Route: Cheap one-pass bulk work to 2026-11-30. Near-unlimited usage, not unlimited. Falls back to DeepSeek on throttle or expiry.
- Benchmark: Tencent launch table. Terminal-Bench 4.0 19.2, ProgramBench 16.0, AutomationBench 52.2. Blind test over 259 tasks: satisfaction 2.79 of 4, median 6.7 min, 0.26 yuan per task, against DeepSeek 3.09 at 10.3 min and 1.20 yuan. Below DeepSeek on every hard coding benchmark.
- Escalation: hand repo-scale, terminal, and multi-pass work to DeepSeek. Tencent recommends the full Hy4, not this tier, for long-horizon engineering.

### opencode/mimo-v2.6-flash-free
- Invoke: `opencode-college/mimo-v2.6-flash-free`. No variant.
- Name: MiMo-V2.6-Flash Free. Status: active. Released: 2026-09-22.
- Description: MiMo Flash model for multimodal coding agents and long-context automation
- Context: 200,000 in, 32,000 out. Input text, image, audio, video. 309B total, 15B active.
- Reasoning: yes, no effort control. Tools: yes. Structured output: not stated. Open weights: yes.
- Policy: collected during the free period to improve the model. Recorded, not ranked.
- Route: Sole audio route and sole video route after the GLM and MiniMax retirements.
- Benchmark: AA Index 26.7, Vals Index 54.8, SWEBench Pro 89.7, Vibe Code 79.0. Document scores: GDP.pdf 9.0, OmniDocBench 87.4. Below the 1M text and vision routes.

### opencode/nemotron-3.5-super-vl-free
- Invoke: `opencode-college/nemotron-3.5-super-vl-free`. Base ref only.
- Name: Nemotron 3.5 Super VL Free. Status: active. Released: 2026-10-15.
- Description: NVIDIA vision-language reasoning model for text, image, and video understanding and agentic tool use
- Context: 1,048,576 in, 131,072 out. Input text, image.
- Reasoning: yes, effort none, minimal, low, medium, high, xhigh. Tools: yes. Structured output: not stated. Open weights: yes.
- Policy: NVIDIA trial terms. Logged for security and product improvement. Recorded, not ranked.
- Route: Primary vision and image route at 1M context, and the image fallback when Hy4 expires. Base ref only; it rejects `reasoningEffort` despite the listed tiers.

### opencode/nemotron-3.5-lightning-free
- Invoke: `opencode-college/nemotron-3.5-lightning-free`. No variant.
- Name: Nemotron 3.5 Lightning Free. Status: active. Released: 2026-08-11. Knowledge cutoff: 2025-09.
- Description: Fast NVIDIA Nemotron MoE for reliable agentic tasks across enterprise workloads
- Context: 262,144 in, 262,144 out. Input text.
- Reasoning: yes, no effort control. Tools: yes. Structured output: yes. Open weights: yes.
- Policy: NVIDIA trial terms. Recorded, not ranked.
- Route: Background scans, classification, and summaries. Small model and title generation.

### opencode/beam-free
- Invoke: `opencode-college/beam-free`. Base ref only.
- Name: Beam Free. Status: active. Released: 2026-10-05. Knowledge cutoff: 2026-06-30.
- Description: Sparse mixture-of-experts reasoning model with 501B total and 23B active parameters for coding and agentic workflows
- Context: 1,048,576 in, 131,072 out. Input text.
- Reasoning: yes, effort low, medium, high, xhigh, max. Tools: yes. Structured output: yes. Open weights: yes.
- Policy: retained 30 days for safety. Regional blocklist applies. Recorded, not ranked.
- Route: Long single replies up to 131k output, 1M text fallback, and cross-family review. Base ref only; it rejects `reasoningEffort` despite the listed tiers.

### opencode/flint-40b-free
- Invoke: `opencode-college/flint-40b-free`, or `#high`.
- Name: Flint 40B Free. Status: active. Released: 2026-10-21. Knowledge cutoff: 2026-06.
- Description: Open-weight mixture-of-experts model with about 2.5B active parameters for local coding agents
- Context: 262,144 in, 65,536 out. Input text.
- Reasoning: yes, effort low, medium, high, xhigh, max. Tools: yes. Structured output: yes. Open weights: yes.
- Policy: may use data during the free period and retains it 30 days. Recorded, not ranked.
- Route: Atomic edits and bulk mechanical work only. Banned from agentic roles.
- Benchmark: Recursive-reported 54.9 Terminal-Bench 2.1, 89.7 SWE-bench Pro v2, 74.2 SWE-bench Verified. Self-reported, not host-measured.

### opencode/iceman-free
- Invoke: `opencode-college/iceman-free`. No variant.
- Name: Iceman Free. Status: active. Released: 2026-11-06.
- Description: Stealth model, free for a limited time.
- Context: 262,144 in, 131,072 out. Input text.
- Reasoning: yes, no effort control. Tools: yes. Structured output: not stated. Open weights: no.
- Policy: data retained and used to improve the model during the free period. Recorded, not ranked.
- Route: Unmeasured. Hold until a measured run beats a listed pick.

### opencode/seaglass-alpha-free
- Invoke: `opencode-college/seaglass-alpha-free`. Base ref only.
- Name: Seaglass Alpha Free. Status: active. Released: 2026-11-26.
- Description: Stealth reasoning model, free for a limited time.
- Context: 1,048,576 in, 131,072 out. Input text.
- Reasoning: yes, but the API rejects `reasoningEffort`. Tools: yes. Structured output: not stated. Open weights: no.
- Policy: not stated. Recorded, not ranked.
- Route: 1M text, compaction, and long documents. Fallback to Beam. Do not use it for a hard coding gate until a measured run exists.
- Benchmark: none published. Treat capability claims as unverified.

### opencode/big-pickle
- Invoke: `opencode-college/big-pickle`. Archived; do not route.
- Name: Big Pickle. Status: active. Released: 2025-10-17. Knowledge cutoff: 2025-01.
- Description: Reasoning model for deliberate analysis, multi-step problem solving, and tool use
- Context: 200,000 in, 32,000 out. Input text.
- Reasoning: yes, no effort control. Tools: yes. Structured output: yes. Open weights: no.
- Policy: may improve the model during the free period. Retention not stated. Recorded, not ranked.
- Benchmark: 50.8% task-resolve rate on Scale AI SWE Atlas Codebase QnA with the mini-swe-agent scaffold.
- Route: Archived. Text only, dominated by DeepSeek.
<!-- END AUTO:cards -->

Cards cover every live free chat model, plus archived Big Pickle. GLM, MiniMax, Crouton, Inkling, LongCat, and Tidepool keep their retirement reason in section 7.

## 10. Devices

### arch-btw, Arch Linux ARM64 chroot, recorded 2026-11-30

- OpenCode 2.4.3. Config `/home/amol/.config/opencode/opencode.json`.
- Credentials: three Console API keys in `auth.json`. The third account is labelled Github; its key id stays `opencode-ronaldo`. The gateway key lives in the gateway env file. Values never recorded.
- Configured prefixes: three Console API key accounts, seven `omni-*` gateway providers, one OAuth `opencode/` stream, and one local `ornith/` route.
- `opencode.json` stores no key material except the dummy 5-character `ornith` key. That server is closed.
- Default model: `opencode-college/deepseek-v4.1-flash-free`.
- Orchestrator agent: `opencode-college/deepseek-v4.1-flash-free`.
- Subagents `explore` and `general`: `opencode-personal/deepseek-v4.1-flash-free`.
- Documents subagent `documents`: `opencode-college/nemotron-3.5-super-vl-free`. Defined at `/home/amol/.config/opencode/agents/documents.md`. A config-only entry does not register; this build discovers new agents from Markdown files.
- Small model and title: `opencode-college/nemotron-3.5-lightning-free`. Compaction: `opencode-college/beam-free`. No gateway credential holds a routing role.
- Gateway: OmniRoute 3.8.54, `http://localhost:20128/v1`, healthy.
- Gateway connections: 14 configured, 13 active, 1 unavailable.
- Local servers on 11434, 1234, 8000, 8080: none listening.
- Steps this period: 7.5k over 155 prompts, 50 sessions, 196 subagents, 12 active days.

## 11. Drift watchlist

- Console free chat list fell from 13 to 10 between 2026-11-16 and 2026-11-30. Retired: GLM-5.3-Flash Free on 2026-11-18, MiniMax M3.1 Flash Free on 2026-11-17, Inkling 2 Small Free and LongCat 2.5 Free on 2026-11-30.
- GLM-5.3-Flash is paid only, `opencode/glm-5.3-flash`. The free ref is absent from the CLI and every prefix. MiniMax is paid only, `opencode/minimax-m3`. The free ref is absent everywhere.
- Inkling and LongCat return `ModelDeprecated`, not `Model unavailable`. The CLI and catalog dropped both on 2026-11-30. The old LongCat 100/day cap retired with the model.
- The 2026-11-30 retirements removed the 1M vision and 1M text specialists in one day. Seaglass replaced the text side and Super VL replaced the image side.
- Seaglass is stealth. It has no public benchmark, no published end date, and no stated data policy. It rejects `reasoningEffort` despite listed tiers. Probe it before each session.
- Hy4 flash is closed-weight with no independent benchmark sweep. Tencent's numbers come from its own launch post. Treat them as directional. The window closes 2026-11-30.
- Tidepool is a phantom under `opencode/` only. It is absent from the three API prefixes and returns `Model unavailable`.
- Jev is a decision model on the API prefixes, not a chat route. `opencode models` does not list it.
- The Console account formerly labelled Ronaldo is now Github. The prefix and auth key stay `opencode-ronaldo`; only the label changed.
- Gateway entries: 445 advertised, 363 catalog, 96 wired chat refs. Console: 114 refs, 41 free-priced. Total CLI: 211 refs.
- Codex expiry moved to 2026-12-09 for both accounts. `cline` expires 2026-11-30 and still fails `beam-free` with HTTP 500.
- `nemotron-3-ultra-free` is still listed in the docs free set but absent from the Console catalog.
- Console free list and gateway connection list change independently. Check both.
- `duckduckgo-web` is active but exposes no wired models. Recheck after each gateway upgrade.
- `gemini` model map is stale. Verify a branded model before routing.
- Use the CLI as the routing source of truth for Console chat refs. Use `/v1/models` for gateway refs.
- A Console retirement is silent at the ref level. The ref disappears from `opencode models` and the request returns `ModelDeprecated` or `Model unavailable`. Probe the free set after every OpenCode upgrade.

## 12. Privacy and data handling

This section is a record. It does not rank, filter, or reorder any route.

| Scope | Training | Retention |
| :--- | :--- | :--- |
| Console default | not used | zero retention |
| DeepSeek V4.1 Flash Free | not used | zero retention |
| Hy4 flash Free | not used | zero retention during the free window |
| Seaglass Alpha Free | not stated | not stated |
| Beam Free | not used | 30 days, regional blocklist |
| Nemotron 3.5 Lightning, 3.5 Super VL | NVIDIA trial terms | logged, not linked to identity |
| MiMo-V2.6-Flash Free | collected to improve the model | during the free period |
| Flint 40B Free | may improve the model | 30 days |
| Iceman Free | retained and used to improve the model | during the free period |
| Big Pickle | may improve the model | not stated |
| Codex via gateway | governed by the OpenAI account plan | check before use |
| OpenRouter, Mistral, Cline, Gemini, Groq | governed by each upstream account | check before use |

Rules:

- Record the policy. Do not route on it.
- Do not assume a model is safer because its vendor states zero retention. Hosting jurisdiction, logging, and upstream account terms still apply.
- Keep secrets out of prompts on every route. That is a workflow rule, not a model choice.
- Re-read the Console privacy page after any upgrade. The MiMo and GLM entries both changed inside one month.
- Seaglass and Tidepool do not state a policy in the catalog. Do not treat a stealth model as zero-retention by default.

## 13. Policy

- R1 step efficiency: fewest expected steps for the class wins.
- R2 quality gate: a model must clear the class minimum. A cheap failure is not a saving.
- R3 domain economy: Console API key first, then OAuth, then gateway. Failover across the three Console accounts before any model downgrade.
- R4 capability fit: tools, reasoning control, modalities, context length.
- R5 data policy is recorded, not ranked. Training use, retention length, and hosting country never demote a route.
- R6 review work uses a different model family than the author.
- R7 archive is inert. A model returns only with a measurement.
- R8 no key material in `opencode.json`. Keys live in `auth.json` or the gateway env file.
- R9 promotion overlay: a dated free window may take one class. It must name an end date, a cap, and a fallback. A promotion never blocks a session.
- R10 shared caps: rotate prefixes only on per-account caps. A model cap shared across prefixes does not fail over.
- R11 benchmark prior: a vendor table is directional. A competitor score is not a host measurement. Promote only on a step count from section 14.
- R12 durable default: the root default must be a permanent model. A dated window may hold a task class, never the root setting.
- R13 capability escalation: start on DeepSeek. Escalate only for a capability, modality, or context gap, never for price. Record the trigger in section 3.1.
- R14 modality routing: video and audio go to MiMo, text above 200k to Seaglass, images and scans to Super VL, PDF attachments to Codex Luna.
- R15 expiry hygiene: no routing role may depend on a gateway credential with a known expiry date.
- R16 delegation economy: free Console first; a live promotion only if it fits the class; otherwise the section 3 model with the fewest expected steps. The orchestrator records the ref and the reason.
- R17 invocation form: every tool and CLI call names `provider/model` or `provider/model#variant`. Failover changes the prefix only; capability changes the model.
- Override: a dated measurement with a stated method replaces a pick.

## 14. Provenance and measurements

Checked 2026-11-30.

- Host: `opencode --version` 2.4.3. Gateway 3.8.54.
- Free set: 10 distinct live Console free chat models, down from 13 on 2026-11-16. One decision model, `jev-1.13-free`, on each API prefix. One phantom, `tidepool-alpha-free`, under `opencode/` only.
- Console probes 2026-11-30, college prefix, wall clock: lightning 1 s, flint 2 s, super-vl 2 s, big-pickle 3 s, deepseek 4 s, hy4 4 s, mimo 4 s, iceman 9 s, beam 13 s, seaglass 20 s. All ten live chat models answered.
- Probe follow-up 2026-11-30 20:44: the college key returned `Free usage limit reached` on every free ref. That is an account-level throttle, not ten model failures. Rotate the prefix before changing the model.
- Retirement probes 2026-11-30: `inkling-2-small-free` and `longcat-2.5-free` returned `ModelDeprecated`. `tidepool-alpha-free` returned `Model unavailable`. None is in the catalog.
- Catalog pull 2026-11-30 through `fm-sync`: gateway 445 advertised, 363 catalog rows, 93 usable chat models across 7 providers. Console: 3 accounts, 30 free chat refs, 3 decision refs, 10 chat per account. Allowlist 17 patterns, unchanged.
- CLI counts 2026-11-30: 211 refs total, 96 `omni-*`, 114 Console refs, 41 free-priced Console refs, 1 local `ornith`.
- Gateway probes 2026-11-18: `codex/gpt-5.6-terra` 6 s, `codex/gpt-5.6-luna` 6 s. Both answered OK. On 2026-11-30 the Codex CLI probe exits 0 with empty stdout, so treat the PDF route as unverified until a chat call returns content.
- Gateway connections 2026-11-30: 14 configured, 13 active, 1 unavailable. Expiry: both codex accounts 2026-12-09, cline 2026-11-30.
- Account rename 2026-11-30: Console credential metadata reports `orgName: Github` for account `acc_01M1GXNN4V9J56437NN6A97VD5`, org `org_01M56WEVTMCT6R7RMJWBH6JR2Y`. The key id stays `opencode-ronaldo`; the provider display name is now `OC Github`.
- Benchmark sources: Thinking Machines launch table, checked 2026-11-18. It reports Inkling 2 Small, GLM-5.3-Flash, MiMo V2.6 Flash, MiniMax M3.1 Flash, and DeepSeek V4.1 Flash on one harness. Inkling, GLM, and MiniMax are now retired; the DeepSeek and MiMo rows remain usable.
- DeepSeek rows: AA Index 32.6, Vals Index 61.3, DeepSWE 77.0, Terminal Bench Science 12.9, Vibe Code 87.7, ComplexConstraints 50.4, AA-LCR 82.7, non-hallucination 35.9.
- MiMo rows: AA Index 26.7, Vals Index 54.8, SWEBench Pro 89.7, Vibe Code 79.0, GDP.pdf 9.0, OmniDocBench 87.4.
- Retired comparison, kept for provenance: Inkling led GDP.pdf 25.2, OmniDocBench 94.6, PerceptionBench 64.7, AA-LCR 83.3, and non-hallucination 73.3. Seaglass and Super VL have no equivalent published sweep yet.
- Benchmark sources: Tencent blind test over 259 tasks and 85 internal users, checked 2026-11-16. DeepSeek satisfaction 3.09 at 10.3 min and 1.20 yuan. Hy4 flash 2.79 at 6.7 min and 0.26 yuan.
- Benchmark sources: Tencent launch table checked 2026-11-16. Hy4 flash Terminal-Bench 4.0 19.2, ProgramBench 16.0, AutomationBench 52.2.
- Every launch table above is directional. No free Console model has a host-measured step count yet. Seaglass has no published benchmark at all.

Measurement protocol for a pick change:

1. Fix one task with a stated acceptance check.
2. Run the candidate and the incumbent on the same task.
3. Record prompt, steps, tool calls, domain, and pass or fail.
4. Promote on fewer steps with a pass. Demote on failure, not on slowness.

## 15. Stats

<!-- BEGIN AUTO:stats -->
- Console free models: 10 distinct live chat, plus 1 decision model. 11 chat listed, including one phantom ref.
- Console free refs: 41 across 4 prefixes. 11 on `opencode/`, 10 on each API prefix. Plus 3 decision refs.
- Retired in the last thirteen days: GLM-5.3-Flash Free, MiniMax M3.1 Flash Free, Crouton Alpha Free, Inkling 2 Small Free, LongCat 2.5 Free.
- Routed Console accounts: 3. The third is labelled Github; its key id stays `opencode-ronaldo`. Anonymous `opencode/` is OAuth fallback.
- Gateway connections: 14 configured. Working 5, partial 3, no models 5, unavailable 1.
- Gateway providers usable: 7. Fully working 4, partial 3.
- Gateway model entries: 445 live, 363 catalog, 96 wired.
- Shortlist: 8 entries across 2 domains.
- Live windows: Hy4 flash to 2026-11-30 (final day), Seaglass Alpha no published end. Neither is a default.
- Key material in `opencode.json`: none, except the dummy local `ornith` key.
- Next credential expiry: cline 2026-11-30, codex 2026-12-09. No routing role depends on either.
- Host: OpenCode 2.4.3, OmniRoute 3.8.54, Arch Linux ARM64 chroot, `arch-btw`.
- Collected: 2026-11-30.
<!-- END AUTO:stats -->
