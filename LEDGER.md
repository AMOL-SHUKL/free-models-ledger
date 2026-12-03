# Free Models Ledger

Zero-price model routing table. Unit of cost is one request (step), not one token. Two quota domains: OpenCode Console (per-account cap) and OmniRoute gateway (per-upstream cap).

**Default & orchestrator: `opencode-college/deepseek-v4.1-flash-free`. Compaction, >32k out & 1M text: `opencode-college/seaglass-alpha-free`. 1M vision: `opencode-college/nemotron-3.5-super-vl-free`. Video/audio: `opencode-college/mimo-v2.6-flash-free`. Hy4 flash promo expired 2026-11-30; `beam-free` deprecated 2026-12-02. Zero secrets in `opencode.json`.**

## 1. The Metric

Pick the model with the fewest expected steps in the cheapest domain that clears the quality gate. Data retention and training terms are recorded in Section 12, never used to rank routes.

## 2. Domains

Spend Console API keys (order 1) -> OAuth (order 2) -> gateway (order 3). OAuth seats and Console API keys drain separate quota buckets (verified 2026-10-28). Third Console account label is `OC Github`; auth id stays `opencode-ronaldo`.

| Domain | Prefix | Auth | Cap / Expiry | State | Order |
| :--- | :--- | :--- | :--- | :--- | ---: |
| Console College | `opencode-college/` | API key (`auth.json`) | high throughput | primary | 1 |
| Console Personal | `opencode-personal/` | API key (`auth.json`) | high throughput | failover 1 | 1 |
| Console Github | `opencode-ronaldo/` | API key (`auth.json`) | high throughput | failover 2 | 1 |
| OpenCode OAuth | `opencode/` | OAuth (`/connectors`) | ~200 steps/seat | fallback | 2 |
| Gateway Codex | `omni-codex/` | OAuth (2 accounts) | plan, exp 2026-12-09 | verified | 3 |
| Gateway OpenRouter | `omni-openrouter/` | API key | free-tier limits | verified | 3 |
| Gateway Mistral | `omni-mistral/` | API key | free tier | verified | 3 |
| Gateway AI Horde | `omni-aihorde/` | none (anonymous) | shared queue | verified | 3 |
| Gateway Cline | `omni-cline/` | OAuth | exp 2026-12-02 | partial (500/402) | 3 |
| Gateway Gemini | `omni-gemini/` | API key | gemma only | partial (404) | 3 |
| Gateway Groq | `omni-groq/` | API key | 413 in OpenCode | partial | 3 |
| Local LFM3 | `lfm3/` | dummy `"local"` | port 8080 closed | offline | - |

## 3. Shortlist & Invocation Contract

Seven active classes. Anything absent is archived (Section 7).

| Class | Invoke exactly | Domain | Why it wins | Fallback |
| :--- | :--- | :--- | :--- | :--- |
| Default, hard agentic, bulk | `opencode-college/deepseek-v4.1-flash-free` | Console API | AA 32.6, DeepSWE 77.0, Vibe 87.7, ComplexConstraints 50.4 | `opencode-personal/`, `opencode-ronaldo/`, `omni-codex/codex/gpt-5.6-terra` |
| 1M text, long documents | `opencode-college/seaglass-alpha-free` | Console API | 1M in, 131k out, text only, unmeasured | `opencode-college/iceman-free` |
| Compaction, >32k output | `opencode-college/seaglass-alpha-free` | Console API | 1M in, 131k out, text only, unmeasured | `opencode-college/iceman-free` |
| Vision, images to 1M | `opencode-college/nemotron-3.5-super-vl-free` | Console API | 1M in with image, 131k out, open weights | `opencode-college/mimo-v2.6-flash-free` (<200k) |
| Video and audio input | `opencode-college/mimo-v2.6-flash-free` | Console API | Sole free audio and video route | none |
| Small, titles, scans | `opencode-college/nemotron-3.5-lightning-free` | Console API | 1-2 s, 262k out, no tiers | `opencode-college/flint-40b-free` |
| PDF input | `omni-codex/codex/gpt-5.6-luna` | Gateway | Sole PDF route (2026-11-30 CLI empty stdout; unverified) | `omni-codex/codex/gpt-5.6-terra` |

- **Prefix failover** on `Free usage limit reached`: keep model ID, rotate `opencode-college/` -> `opencode-personal/` -> `opencode-ronaldo/` -> `opencode/`. Stop if all four throttle.
- **Dead ref** on `Model unavailable` or `ModelDeprecated`: stop; do not rotate prefix.
- **Variants** (`provider/model#variant`, tested 2026-11-30): `deepseek-v4.1-flash-free` supports `#low`, `#high`, `#max`; `flint-40b-free` supports `#low`..`#max`. `seaglass-alpha-free` and `nemotron-3.5-super-vl-free` **reject `reasoningEffort`**; use base ref only. On `unsupported_parameter: reasoningEffort`, drop `#variant` and retry once.
- **Shapes**: subagent `{"agent":"general","description":"label","prompt":"task + gate","model":"opencode-college/deepseek-v4.1-flash-free"}`; CLI `opencode run -m opencode-college/deepseek-v4.1-flash-free "task"`.

## 4. Gateway

15 configured connections vs 7 model-exposing providers (95 wired chat refs).

| Connection | Auth | State | Notes |
| :--- | :--- | :--- | :--- |
| `codex` (ronaldoamol.9699, amolshukla.bcr21221) | OAuth (2) | working | Priority 1 -> 2; both expire 2026-12-09 |
| `openrouter`, `mistral` | API key | working | Upstream free-tier limits |
| `aihorde` | none | working | Anonymous shared queue (`horde/` needs key) |
| `cline` (ronaldoamol.9699) | OAuth | partial | `beam-free` 500; paid 402; exp 2026-12-03 (2026-11-30 window) |
| `gemini` (Ronaldo Free) | API key | partial | `gemma-*` works; branded `gemini-*` 404 |
| `groq` (main) | API key | partial | OpenCode prompt hits 413 payload too large |
| `nvidia` (Ronaldo), `duckduckgo-web`, `cloudflare-playground`, `theoldllm`, `chipotle`, `uncloseai` | key/none | active | 6 active connections with 0 wired models |
| `felo-web` | none | unavailable | Connection disabled (1 unavailable) |

## 5. Step Budget & Policy

Budget sums to 100% (Hy4 flash 15% share returned to DeepSeek after 2026-11-30 expiry; Beam 10% merged into Seaglass 2026-12-02):
50% DeepSeek (hard agentic/bulk), 30% Seaglass (1M text/compaction/>32k out), 10% Lightning (scans/small/titles), 5% MiMo (audio/video), 5% Super VL (1M vision).

Policy: R1 fewest steps wins; R2 quality gate first; R3 Console API -> OAuth -> gateway; R4-R5 capability fit, record privacy without ranking; R6 cross-family review; R7 archive returns only via dated measurement; R8 zero secrets in `opencode.json`; R9-R12 permanent root default, promos never block; R13-R17 escalate on capability/modality/context only, keep expiring gateway creds out of routing roles, record every route.

## 6. Promotions & Expiries

- **Live promo**: `seaglass-alpha-free` (2026-11-26 .. unpublished; cap unpublished; fallback `iceman-free`; base ref only; probe before use).
- **Expired promo**: `hy4-flash-free` (2026-11-16 .. 2026-11-30; **expired 2026-11-30**; bulk priority removed, returns to DeepSeek).
- **Retired Nov-Dec 2026**: `beam-free` (2026-12-02, deprecated upstream), `inkling-2-small-free`, `longcat-2.5-free` (2026-11-30, `ModelDeprecated`), `glm-5.3-flash-free` (11-18), `minimax-m3.1-flash-free` (11-17), `crouton-alpha-free` (11-09).
- **Credential expiries**: `cline` ronaldoamol.9699 expires `2026-12-03` (prev `2026-11-30`; excluded from routing); `codex` (both accounts) expire `2026-12-09` (PDF fallback fails until manual OAuth re-auth).

## 7. Archive, Do Not Route

Console has 9 distinct live free chat models (`AUTO:inventory`): 8 routable candidates + 1 archived (`opencode/big-pickle`).

| Ref / Connection | Reason |
| :--- | :--- |
| `opencode/big-pickle` | 1 of 9 live Console free chat models; text only, closed weights, dominated by DeepSeek |
| `opencode/beam-free` | Deprecated upstream 2026-12-02; compaction and >32k out moved to `seaglass-alpha-free` |
| `opencode/tidepool-alpha-free` | Phantom ref under `opencode/` only; returns `Model unavailable` |
| `opencode/hy4-flash-free` (promo priority) | Promo window ended 2026-11-30; still live in Console, displaced by DeepSeek |
| `opencode/{inkling-2-small,longcat-2.5,glm-5.3-flash,minimax-m3.1-flash,crouton-alpha}-free` | Retired Nov 2026 (`ModelDeprecated` or absent) |
| `opencode/nemotron-3-ultra-free`, `longcat-2.5-preview-free`, `opencode/*` paid | Absent from free catalog or non-free paid refs |
| `omni-groq/*`, `omni-cline/*`, `omni-gemini/gemini-*`, `lfm3/*`, `omni-aihorde/*` | Groq 413; Cline 500/402 + expiring; Gemini 404; LFM3 offline; AI Horde slow queue |
| `duckduckgo-web`, `cloudflare-playground`, `theoldllm`, `chipotle`, `uncloseai`, `felo-web` | No wired models or disabled |

## 8. Console Inventory

<!-- BEGIN AUTO:inventory -->
| Ref | Ctx | Out | Input | Tools | Variants | Released | Policy | Canonical |
| :--- | ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| `opencode/big-pickle (arch)` | 195k | 31k | text | y | - | 2025-10-17 | may-use-during-free-period | - |
| `opencode/deepseek-v4.1-flash-free` | 195k | 31k | text,image | y | low,high,max | 2026-10-17 | zero-retention | deepseek/deepseek-v4.1-flash-1017 |
| `opencode/flint-40b-free` | 256k | 64k | text | y | low,medium,high,xhigh,max | 2026-10-21 | may-use-during-free-period | recursive/flint |
| `opencode/hy4-flash-free` | 1024k | 64k | text,image | y | none,high | 2026-11-16 | zero-retention | tencent/hy4-flash |
| `opencode/iceman-free` | 256k | 128k | text | y | - | 2026-11-06 | may-use-during-free-period | - |
| `opencode/mimo-v2.6-flash-free` | 195k | 31k | text,image,audio,video | y | - | 2026-09-22 | may-use-during-free-period | xiaomi/mimo-v2.6-flash |
| `opencode/nemotron-3.5-lightning-free` | 256k | 256k | text | y | - | 2026-08-11 | nvidia-trial-terms | nvidia/nemotron-3.5-lightning |
| `opencode/nemotron-3.5-super-vl-free` | 1024k | 128k | text,image | y | base (rejects) | 2026-10-15 | nvidia-trial-terms | nvidia/nemotron-3.5-super-vl-120b-a12b |
| `opencode/seaglass-alpha-free` | 1024k | 128k | text | y | base (rejects) | 2026-11-26 | not-stated | - |
<!-- END AUTO:inventory -->

`opencode/` lists 10 free chat refs (9 live + phantom `tidepool-alpha-free`); API prefixes list the 9 live chat models + decision model `jev-1.13-free` (64k ctx, System One endpoint, not chat).

## 9. Cards

<!-- BEGIN AUTO:cards -->
- **opencode/deepseek-v4.1-flash-free** (open-weights): `opencode-college/deepseek-v4.1-flash-free` (`#low`,`#high`,`#max`). Root default, orchestrator, hard agentic, bulk. AA Index 32.6, DeepSWE 77.0, Vibe Code 87.7; non-hallucination 35.9 (verify facts on docs).
- **opencode/seaglass-alpha-free** (closed-weights): `opencode-college/seaglass-alpha-free` (base only; rejects `reasoningEffort`). 1M text, compaction, >32k out. Fallback to Iceman. No published benchmark; probe before use.
- **opencode/nemotron-3.5-super-vl-free** (open-weights): `opencode-college/nemotron-3.5-super-vl-free` (base only; rejects `reasoningEffort`). 1M vision and `documents` subagent. Rejects reasoningEffort; use base ref only.
- **opencode/mimo-v2.6-flash-free** (open-weights): `opencode-college/mimo-v2.6-flash-free`. Sole free audio and video route. AA Index 26.7, SWEBench Pro 89.7, OmniDocBench 87.4.
- **opencode/nemotron-3.5-lightning-free** (open-weights): `opencode-college/nemotron-3.5-lightning-free`. Small model, title generation, fast 1-2 s background scans and classification.
- **opencode/flint-40b-free** (open-weights): `opencode-college/flint-40b-free` (`#low`,`#medium`,`#high`,`#xhigh`,`#max`). Atomic edits and bulk mechanical work only; banned from agentic roles. Self-reported 74.2 SWE-bench Verified.
- **opencode/hy4-flash-free** (open-weights): `opencode-college/hy4-flash-free` (`#none`,`#high`). Promotional window expired 2026-11-30; bulk priority returned to DeepSeek. Live in Console (open weights).
- **opencode/iceman-free** (closed-weights): `opencode-college/iceman-free`. Unmeasured stealth fallback for Seaglass (compaction, >32k out). Hold until measured run exists.
- **opencode/big-pickle** (closed-weights): `opencode-college/big-pickle` (archived). Archived by preference (text only, closed weights, dominated by DeepSeek). 50.8% SWE Atlas QnA.
<!-- END AUTO:cards -->

## 10. Devices

<!-- BEGIN AUTO:devices -->
- **arch-btw** (Arch Linux ARM64 chroot, 2026-12-03): OpenCode `2.4.3`, OmniRoute `3.8.54` (healthy, 14/15 active).
- Config `/home/amol/.config/opencode/opencode.json` (0 secrets): default `opencode-college/deepseek-v4.1-flash-free`, small `opencode-college/nemotron-3.5-lightning-free`, compaction `opencode-college/seaglass-alpha-free`.
- Agents (9): `build`, `compaction`=seaglass-alpha-free, `documents`=nemotron-3.5-super-vl-free, `explore`=deepseek-v4.1-flash-free, `general`=deepseek-v4.1-flash-free, `orchestrator`=deepseek-v4.1-flash-free, `plan`, `summary`, `title`=nemotron-3.5-lightning-free. Ports open: 8080; closed: 11434,1234,8000.
<!-- END AUTO:devices -->

## 12. Privacy & Provenance

Data policy is recorded, never ranked. Keep secrets out of prompts.
- Zero retention / not trained: Console default, `deepseek-v4.1-flash-free`, `hy4-flash-free` (free window).
- Retained 30d: `flint-40b-free` (may improve). (`beam-free` deprecated upstream 2026-12-02.)
- NVIDIA trial (logged, unlinked): `nemotron-3.5-lightning-free`, `nemotron-3.5-super-vl-free`.
- May improve during free period: `mimo-v2.6-flash-free`, `iceman-free`, `big-pickle`. Unstated: `seaglass-alpha-free`.
- Gateway (`codex`, `openrouter`, `mistral`, `cline`, `gemini`, `groq`): upstream account terms.
- Probes (2026-11-30, `opencode-college/`): lightning 1s, flint 2s, super-vl 2s, big-pickle 3s, deepseek 4s, hy4 4s, mimo 4s, iceman 9s, beam 13s, seaglass 20s. Benchmarks (Thinking Machines 11-18, Tencent 11-16) are directional only.

## 15. Stats

<!-- BEGIN AUTO:stats -->
- Console free chat: 9 distinct live (8 routable, 1 archived `big-pickle`), +1 decision (`jev-1.13-free`), +1 phantom (`tidepool-alpha-free`).
- CLI refs: 205 total (109 Console [37 free], 95 gateway chat across 7 providers, 1 `lfm3`).
- Gateway: 15 connections (14 active, 1 unavailable). Shortlist: 7 lanes. Live promo: `seaglass-alpha-free`. Expired: `hy4-flash-free` (2026-11-30).
- Expiries (3): `codex` 2026-12-09, `cline` 2026-12-03, `codex` 2026-12-09. Collected: 2026-12-03.
<!-- END AUTO:stats -->
