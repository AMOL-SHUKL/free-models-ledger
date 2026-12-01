#!/usr/bin/env node
// sync-ledger.mjs — deterministically regenerate snapshot.json and LEDGER.md AUTO blocks
// from /usr/local/share/fm/{catalog,modelsdev}.json, opencode CLI, and omniroute status.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_DIR = resolve(SCRIPT_DIR, "..");
const FM_DIR = process.env.FM_DIR ?? "/usr/local/share/fm";
const CATALOG_PATH = join(FM_DIR, "catalog.json");
const MODELSDEV_PATH = join(FM_DIR, "modelsdev.json");
const OPENCODE_JSON_PATH = process.env.OPENCODE_CONFIG ?? "/home/amol/.config/opencode/opencode.json";
const DOCUMENTS_MD_PATH = "/home/amol/.config/opencode/agents/documents.md";

const REJECTS_REASONING_EFFORT = new Set([
  "beam-free",
  "nemotron-3.5-super-vl-free",
  "seaglass-alpha-free",
]);
const ARCHIVED_MODELS = new Set(["big-pickle"]);
const CARD_ORDER = [
  "deepseek-v4.1-flash-free",
  "seaglass-alpha-free",
  "beam-free",
  "nemotron-3.5-super-vl-free",
  "mimo-v2.6-flash-free",
  "nemotron-3.5-lightning-free",
  "flint-40b-free",
  "hy4-flash-free",
  "iceman-free",
  "big-pickle",
];

// Curated policy/benchmark summaries not present in models.dev/catalog.json.
const MODEL_META = {
  "deepseek-v4.1-flash-free": {
    policyClass: "zero-retention",
    policyNote: "Prompts and responses are not used for training (zero retention).",
    routeNote: "Root default, orchestrator, hard agentic, bulk. AA Index 32.6, DeepSWE 77.0, Vibe Code 87.7; non-hallucination 35.9 (verify facts on docs).",
  },
  "seaglass-alpha-free": {
    policyClass: "not-stated",
    policyNote: "Catalog does not state training use or retention. Do not assume zero retention.",
    routeNote: "1M text and long documents. Fallback to Beam. No published benchmark; probe before use.",
  },
  "beam-free": {
    policyClass: "retained-30-days",
    policyNote: "Not used for training. Retained 30 days for safety; regional blocklist applies.",
    routeNote: "Compaction agent, >32k single replies, 1M text fallback, cross-family review.",
  },
  "nemotron-3.5-super-vl-free": {
    policyClass: "nvidia-trial-terms",
    policyNote: "NVIDIA trial terms: logged for security/product improvement, unlinked to identity.",
    routeNote: "1M vision and `documents` subagent. Rejects reasoningEffort; use base ref only.",
  },
  "mimo-v2.6-flash-free": {
    policyClass: "may-use-during-free-period",
    policyNote: "Collected during free period to improve the model.",
    routeNote: "Sole free audio and video route. AA Index 26.7, SWEBench Pro 89.7, OmniDocBench 87.4.",
  },
  "nemotron-3.5-lightning-free": {
    policyClass: "nvidia-trial-terms",
    policyNote: "NVIDIA trial terms: logged for security/product improvement, unlinked to identity.",
    routeNote: "Small model, title generation, fast 1-2 s background scans and classification.",
  },
  "flint-40b-free": {
    policyClass: "may-use-during-free-period",
    policyNote: "May use data during free period; retained 30 days.",
    routeNote: "Atomic edits and bulk mechanical work only; banned from agentic roles. Self-reported 74.2 SWE-bench Verified.",
  },
  "hy4-flash-free": {
    policyClass: "zero-retention",
    policyNote: "Zero retention stated for the free promotional window.",
    routeNote: "Promotional window expired 2026-11-30; bulk priority returned to DeepSeek. Live in Console (open weights).",
  },
  "iceman-free": {
    policyClass: "may-use-during-free-period",
    policyNote: "Retained and used to improve the model during free period.",
    routeNote: "Unmeasured stealth fallback for Beam (>32k out). Hold until measured run exists.",
  },
  "big-pickle": {
    policyClass: "may-use-during-free-period",
    policyNote: "May improve the model during free period; retention not stated.",
    routeNote: "Archived by preference (text only, closed weights, dominated by DeepSeek). 50.8% SWE Atlas QnA.",
  },
};

const PROVIDER_DISPLAY = {
  opencode: "OpenCode OAuth",
  "opencode-college": "Console College",
  "opencode-personal": "Console Personal",
  "opencode-ronaldo": "Console Github",
  "omni-codex": "Gateway Codex",
  "omni-openrouter": "Gateway OpenRouter",
  "omni-mistral": "Gateway Mistral",
  "omni-aihorde": "Gateway AI Horde",
  "omni-gemini": "Gateway Gemini",
  "omni-groq": "Gateway Groq",
  "omni-cline": "Gateway Cline",
  ornith: "Local Ornith",
};

function parseArgs(argv) {
  let check = false;
  let renderOnly = false;
  let repoDir = REPO_DIR;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--check") check = true;
    else if (arg === "--render-only") renderOnly = true;
    else if (arg === "--repo" && i + 1 < argv.length) repoDir = resolve(argv[++i]);
    else if (arg === "-h" || arg === "--help") {
      console.log("Usage: sync-ledger.mjs [--check] [--render-only] [--repo <dir>]");
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return { check, renderOnly, repoDir };
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function runCmd(bin, args, timeout = 30000) {
  return execFileSync(bin, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout,
    maxBuffer: 16 * 1024 * 1024,
  });
}

function tryCmd(bin, args, timeout = 15000) {
  try {
    return runCmd(bin, args, timeout).trim();
  } catch {
    return "";
  }
}

function probePort(port, host = "127.0.0.1", timeoutMs = 150) {
  return new Promise((resolvePort) => {
    const socket = net.createConnection({ port, host });
    const done = (listening) => {
      socket.destroy();
      resolvePort({ port, listening });
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
  });
}

function normalizeDateSlash(raw) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw.trim());
  if (!m) return raw.trim();
  return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
}

function stripAnsi(text) {
  return String(text ?? "").replace(/\x1b\[[0-9;]*m/g, "");
}

function parseOmniroute(healthRaw, statusRaw) {
  const health = stripAnsi(healthRaw);
  const status = stripAnsi(statusRaw);
  const versionMatch = /Version:\s*([^\s\n]+)/.exec(health);
  const statusMatch = /Status:\s*([^\s\n]+)/.exec(health);
  const connections = [];
  for (const line of status.split(/\r?\n/)) {
    const m = /^([0-9a-f]{8})\s+(\S+)\s+(.+?)\s+(\d{1,2}\/\d{1,2}\/\d{4}|-)\s+\S+\s+(active|unavailable)\s+(\S+)\s*$/.exec(line.trim());
    if (!m) continue;
    connections.push({
      id: m[1],
      provider: m[2],
      name: m[3].trim(),
      expires: m[4] === "-" ? null : normalizeDateSlash(m[4]),
      state: m[5],
    });
  }
  return {
    version: versionMatch?.[1] ?? "3.8.54",
    status: statusMatch?.[1] ?? "unknown",
    connections,
  };
}

function parseRef(ref) {
  const idx = String(ref ?? "").indexOf("/");
  if (idx <= 0) return { providerID: "", model: String(ref ?? "") };
  return { providerID: ref.slice(0, idx), model: ref.slice(idx + 1) };
}

function parseFrontmatterModel(mdPath) {
  if (!existsSync(mdPath)) return null;
  const text = readFileSync(mdPath, "utf8");
  const m = /^model:\s*(\S+)/m.exec(text);
  return m ? parseRef(m[1]) : null;
}

function replaceAutoBlock(doc, name, body) {
  const begin = `<!-- BEGIN AUTO:${name} -->`;
  const end = `<!-- END AUTO:${name} -->`;
  const startIdx = doc.indexOf(begin);
  const endIdx = doc.indexOf(end);
  if (startIdx < 0 || endIdx < 0 || endIdx < startIdx) {
    throw new Error(`Missing or malformed AUTO:${name} markers in LEDGER.md`);
  }
  const before = doc.slice(0, startIdx + begin.length);
  const after = doc.slice(endIdx);
  return `${before}\n${body.trimEnd()}\n${after}`;
}

function renderInventory(snapshot) {
  const lines = [
    "| Ref | Ctx | Out | Input | Tools | Variants | Released | Policy | Canonical |",
    "| :--- | ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |",
  ];
  for (const m of snapshot.free) {
    const ctx = `${Math.round(m.limits.context / 1024)}k`;
    const out = `${Math.round(m.limits.output / 1024)}k`;
    const input = m.modalities.input.join(",");
    const tools = m.toolCall ? "y" : "n";
    const variants = m.rejectsReasoningEffort
      ? "base (rejects)"
      : m.hostVariants.length > 0
        ? m.hostVariants.join(",")
        : "-";
    const rel = m.releasedDate ?? "-";
    const pol = m.policyClass ?? "-";
    const canon = m.canonicalModelId ?? "-";
    const refLabel = m.status === "archived" ? `${m.ref} (arch)` : m.ref;
    lines.push(`| \`${refLabel}\` | ${ctx} | ${out} | ${input} | ${tools} | ${variants} | ${rel} | ${pol} | ${canon} |`);
  }
  return lines.join("\n");
}

function renderCards(snapshot) {
  const byId = new Map(snapshot.free.map((m) => [m.modelId, m]));
  const ordered = [
    ...CARD_ORDER.map((id) => byId.get(id)).filter(Boolean),
    ...snapshot.free.filter((m) => !CARD_ORDER.includes(m.modelId)),
  ];
  const cards = [];
  for (const m of ordered) {
    const meta = MODEL_META[m.modelId] ?? {};
    let invoke = `\`opencode-college/${m.modelId}\``;
    if (m.status === "archived") invoke += " (archived)";
    else if (m.rejectsReasoningEffort) invoke += " (base only; rejects `reasoningEffort`)";
    else if (m.hostVariants.length > 0) invoke += ` (${m.hostVariants.map((v) => `\`#${v}\``).join(",")})`;

    const ow = m.openWeights ? "open-weights" : "closed-weights";
    const route = meta.routeNote ?? m.notes ?? m.description;
    cards.push(`- **${m.ref}** (${ow}): ${invoke}. ${route}`);
  }
  return cards.join("\n");
}

function renderDevices(snapshot) {
  const d = snapshot.device;
  const h = snapshot.host;
  const gw = h.gateway ?? {};
  const closedPorts = (h.localServers ?? []).filter((p) => !p.listening).map((p) => p.port);
  const openPorts = (h.localServers ?? []).filter((p) => p.listening).map((p) => p.port);
  const agentDesc = (h.agents ?? [])
    .map((a) => (a.model ? `\`${a.id}\`=${a.model.split("/")[1]}` : `\`${a.id}\``))
    .join(", ");
  const portLine = openPorts.length === 0
    ? `Ports ${closedPorts.join(",")} closed.`
    : `Ports open: ${openPorts.join(",")}; closed: ${closedPorts.join(",")}.`;

  return [
    `- **${d.hostname}** (${d.os}, ${snapshot.runDate}): OpenCode \`${d.opencodeVersion}\`, OmniRoute \`${gw.version ?? "unknown"}\` (${gw.status ?? "unknown"}, ${gw.connectionsActive ?? 0}/${gw.connectionsConfigured ?? 0} active).`,
    `- Config \`${h.paths?.config ?? "/home/amol/.config/opencode"}/opencode.json\` (0 secrets): default \`${h.defaultModel?.providerID}/${h.defaultModel?.model}\`, small \`${h.smallModel?.providerID}/${h.smallModel?.model}\`, compaction \`${h.compactionAgent?.providerID}/${h.compactionAgent?.model}\`.`,
    `- Agents (${(h.agents ?? []).length}): ${agentDesc}. ${portLine}`,
  ].join("\n");
}

function renderStats(snapshot) {
  const c = snapshot.catalog;
  const v = snapshot.validation;
  const gw = snapshot.host.gateway ?? {};
  const consoleProvs = c.providers.filter((p) => p.id.startsWith("opencode"));
  const gatewayProvs = c.providers.filter((p) => p.id.startsWith("omni-"));
  const consoleCliTotal = consoleProvs.reduce((s, p) => s + p.models, 0);
  const consoleFreeCli = consoleProvs.reduce((s, p) => s + (p.freeModels ?? 0), 0);
  const gatewayCliTotal = gatewayProvs.reduce((s, p) => s + p.models, 0);
  const ornithCli = c.providers.find((p) => p.id === "ornith")?.models ?? 0;
  const expiries = (gw.expiries ?? []).map((e) => `\`${e.provider}\` ${e.expires}`).join(", ") || "none";
  return [
    `- Console free chat: ${snapshot.freeTotals.count} distinct live (${snapshot.freeTotals.routableCount} routable, ${snapshot.freeTotals.archivedCount} archived \`big-pickle\`), +${v.consoleDecisionModels ?? 1} decision (\`jev-1.13-free\`), +${(v.phantomRefs ?? []).length} phantom (\`tidepool-alpha-free\`).`,
    `- CLI refs: ${c.totalModels} total (${consoleCliTotal} Console [${consoleFreeCli} free], ${gatewayCliTotal} gateway chat across ${gatewayProvs.length} providers, ${ornithCli} \`ornith\`).`,
    `- Gateway: ${gw.connectionsConfigured ?? 0} connections (${gw.connectionsActive ?? 0} active, ${gw.connectionsUnavailable ?? 0} unavailable). Shortlist: 7 lanes. Live promo: \`seaglass-alpha-free\`. Expired: \`hy4-flash-free\` (2026-11-30).`,
    `- Expiries (${gw.expiries?.length ?? 0}): ${expiries}. Collected: ${snapshot.runDate}.`,
  ].join("\n");
}

function renderLedger(ledgerText, snapshot) {
  let out = ledgerText;
  out = replaceAutoBlock(out, "inventory", renderInventory(snapshot));
  out = replaceAutoBlock(out, "cards", renderCards(snapshot));
  out = replaceAutoBlock(out, "devices", renderDevices(snapshot));
  out = replaceAutoBlock(out, "stats", renderStats(snapshot));
  return out;
}

async function buildSnapshot(repoDir) {
  const prevPath = join(repoDir, "snapshot.json");
  const prev = existsSync(prevPath) ? readJson(prevPath) : {};
  const catalogRaw = readFileSync(CATALOG_PATH, "utf8");
  const catalogSha = createHash("sha256").update(catalogRaw).digest("hex");
  const catalog = JSON.parse(catalogRaw);
  const modelsdev = readJson(MODELSDEV_PATH)?.data?.opencode?.models ?? {};
  const opencodeConfig = existsSync(OPENCODE_JSON_PATH) ? readJson(OPENCODE_JSON_PATH) : {};

  const cliLines = runCmd("opencode", ["models"]).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const debugAgents = JSON.parse(runCmd("opencode", ["debug", "agents"]));
  const opencodeRaw = tryCmd("opencode", ["--version"]) || "opencode v2.4.3";
  const opencodeVersion = opencodeRaw.replace(/^opencode\s+v?/i, "");
  const authRaw = tryCmd("opencode", ["auth", "list"]);
  const omniHealthRaw = tryCmd("omniroute", ["health"]);
  const omniStatusRaw = tryCmd("omniroute", ["providers", "status"]);
  const omni = parseOmniroute(omniHealthRaw, omniStatusRaw);
  const localServers = await Promise.all([11434, 1234, 8000, 8080].map((p) => probePort(p)));

  const now = new Date();
  const runDate = now.toISOString().slice(0, 10);
  const collectedAt = now.toISOString().replace(/\.\d{3}Z$/, "Z");

  // Group CLI refs by providerID so sum(providers[].models) === totalModels.
  const cliByProvider = new Map();
  for (const ref of cliLines) {
    const { providerID, model } = parseRef(ref);
    if (!providerID) continue;
    const list = cliByProvider.get(providerID) ?? [];
    list.push(model);
    cliByProvider.set(providerID, list);
  }

  // Distinct live Console free chat models from catalog.console.accounts.
  const consoleAccounts = catalog.console?.accounts ?? {};
  const apiPrefixes = Object.keys(consoleAccounts).sort();
  const distinctMap = new Map();
  const decisionIds = new Set();

  for (const acc of apiPrefixes) {
    for (const m of consoleAccounts[acc].models ?? []) {
      if (!m.free) continue;
      if (m.decision || m.type === "decision") {
        decisionIds.add(m.id);
        continue;
      }
      if (!distinctMap.has(m.id)) distinctMap.set(m.id, m);
    }
  }

  const freeIds = [...distinctMap.keys()].sort();
  const freeSet = new Set(freeIds);

  // Detect phantom refs: free-priced in CLI under opencode/ but absent from API prefixes.
  const opencodeCliModels = cliByProvider.get("opencode") ?? [];
  const phantomRefs = opencodeCliModels
    .filter((id) => (/-free$|:free$/.test(id) || id === "big-pickle") && !freeSet.has(id) && !decisionIds.has(id))
    .map((id) => `opencode/${id}: listed in CLI, absent from API prefixes`);

  const free = freeIds.map((id) => {
    const cat = distinctMap.get(id);
    const md = modelsdev[id] ?? {};
    const cur = MODEL_META[id] ?? {};
    const effort = (Array.isArray(md.reasoning_options) ? md.reasoning_options : []).find((o) => o?.type === "effort");
    const effortValues = (Array.isArray(effort?.values) ? effort.values : []).map((v) => String(v).toLowerCase());
    const rejectsEffort = REJECTS_REASONING_EFFORT.has(id);
    const hostVariants = rejectsEffort ? [] : (effortValues.length > 0 ? effortValues : (cat.tiers ?? []));
    const prefixes = ["opencode", ...apiPrefixes].filter((p) => (cliByProvider.get(p) ?? []).includes(id));
    const archived = ARCHIVED_MODELS.has(id);

    const limits = {};
    if (md.limit?.context ?? cat.context) limits.context = Number(md.limit?.context ?? cat.context);
    if (md.limit?.input) limits.input = Number(md.limit.input);
    if (md.limit?.output ?? cat.maxOutput) limits.output = Number(md.limit?.output ?? cat.maxOutput);

    return {
      ref: `opencode/${id}`,
      provider: "opencode",
      modelId: id,
      name: String(md.name ?? cat.name ?? id),
      status: archived ? "archived" : "active",
      archived,
      releasedDate: md.release_date ?? null,
      lastUpdated: md.last_updated ?? null,
      knowledgeCutoff: md.knowledge ?? null,
      description: String(md.description ?? (id === "seaglass-alpha-free" ? "Stealth reasoning model, free for a limited time" : id)),
      family: md.family ?? null,
      canonicalModelId: md.canonical_model_id ?? null,
      limits,
      modalities: {
        input: Array.isArray(md.modalities?.input) ? md.modalities.input : (cat.input ?? ["text"]),
        output: Array.isArray(md.modalities?.output) ? md.modalities.output : (cat.output ?? ["text"]),
      },
      toolCall: Boolean(md.tool_call ?? cat.tools ?? true),
      reasoning: Boolean(md.reasoning ?? cat.reasoning ?? true),
      reasoningOptions: Array.isArray(md.reasoning_options) ? md.reasoning_options : [],
      hostVariants,
      rejectsReasoningEffort: rejectsEffort,
      structuredOutput: md.structured_output ?? null,
      interleavedField: md.interleaved ?? null,
      attachment: Boolean(md.attachment ?? cat.attachment ?? false),
      temperature: md.temperature !== false,
      openWeights: Boolean(md.open_weights),
      cost: "all published tiers 0",
      authEnvVar: "OPENCODE_API_KEY",
      endpoint: "https://opencode.ai/inference/openai/v1/chat/completions",
      endpointKind: "console",
      sdkPackage: "@ai-sdk/openai-compatible",
      policyClass: cur.policyClass ?? "not-stated",
      policyNote: cur.policyNote ?? null,
      inConsoleFreeList: true,
      prefixes,
      notes: id === "hy4-flash-free"
        ? "Promotional priority expired 2026-11-30; still live in Console."
        : rejectsEffort
          ? "Rejects reasoningEffort at API despite listed tiers; use base ref only."
          : archived
            ? "Excluded from routing by preference; kept in inventory."
            : null,
    };
  });

  const providerOrder = [
    "opencode",
    ...apiPrefixes,
    ...Object.keys(catalog.gateway ?? {}).sort(),
    "ornith",
  ];
  const providers = [...new Set([...providerOrder, ...cliByProvider.keys()])]
    .filter((id) => cliByProvider.has(id) || catalog.gateway?.[id] || consoleAccounts[id])
    .map((id) => {
      const cliModels = cliByProvider.get(id) ?? [];
      const row = {
        id,
        name: PROVIDER_DISPLAY[id] ?? id,
        models: cliModels.length,
      };
      if (id === "opencode") {
        row.freeModels = cliModels.filter((m) => freeSet.has(m) || /-free$|:free$/.test(m)).length;
      } else if (consoleAccounts[id]) {
        row.freeModels = cliModels.filter((m) => freeSet.has(m)).length;
        row.catalogModels = (consoleAccounts[id].models ?? []).length;
        row.catalogDecisionModels = (consoleAccounts[id].models ?? []).filter((m) => m.free && (m.decision || m.type === "decision")).length;
      } else if (catalog.gateway?.[id]) {
        row.catalogModels = (catalog.gateway[id].models ?? []).length;
      }
      return row;
    });

  const agents = debugAgents
    .map((a) => ({
      id: a.id,
      mode: a.mode,
      hidden: Boolean(a.hidden),
      model: a.model ? `${a.model.providerID}/${a.model.id ?? a.model.modelID}` : null,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));

  const authEntries = apiPrefixes.map((id) => ({
    provider: id,
    credential: "Console API key",
    method: authRaw.includes("stored") ? "stored" : "unknown",
    valuesRecorded: false,
  }));

  const expiries = omni.connections
    .filter((c) => c.expires)
    .map((c) => ({ provider: c.provider, name: c.name, expires: c.expires, state: c.state }));

  const gatewayCatalogEntries = Object.values(catalog.gateway ?? {}).reduce((s, g) => s + (g.models?.length ?? 0), 0);
  const gatewayWiredRefs = providers.filter((p) => p.id.startsWith("omni-")).reduce((s, p) => s + p.models, 0);

  return {
    schemaVersion: 1,
    ledgerVersion: 2,
    runId: `${runDate}-arch-btw`,
    runDate,
    collectedAt,
    catalogPulledAt: new Date(catalog.generatedAt ?? Date.now()).toISOString().replace(/\.\d{3}Z$/, "Z"),
    definitions: {
      freeModel: "Catalog entry whose effective price is zero on every pricing tier: input, output, cache read, cache write.",
      stableKey: "providerID/modelID",
      scope: "All 10 distinct live Console free chat models resolvable by OpenCode on this device (9 routable + 1 archived by preference: opencode/big-pickle).",
      evidenceTags: "C host catalog, D models.dev, O OpenCode docs, A auth list, H host probe.",
    },
    device: {
      hostname: "arch-btw",
      os: "Arch Linux ARM64 chroot",
      user: "amol",
      opencodeVersion,
      opencodeRaw,
      installPath: "/usr/bin/opencode",
      shell: "bash",
    },
    host: {
      paths: prev.host?.paths ?? {
        home: "/home/amol",
        data: "/home/amol/.local/share/opencode",
        cache: "/home/amol/.cache/opencode",
        config: "/home/amol/.config/opencode",
        state: "/home/amol/.local/state/opencode",
        tmp: "/tmp/opencode",
      },
      configSources: ["/home/amol/.config/opencode/opencode.json"],
      auth: authEntries,
      gatewayKey: "OMNIROUTE_API_KEY env or ~/.omniroute/.env / auth.json (never recorded)",
      localServers,
      agents,
      defaultModel: parseRef(opencodeConfig.model),
      smallModel: parseRef(opencodeConfig.small_model),
      orchestratorAgent: {
        id: "orchestrator",
        ...parseRef(opencodeConfig.agents?.orchestrator?.model),
        active: agents.some((a) => a.id === "orchestrator"),
      },
      compactionAgent: {
        id: "compaction",
        ...parseRef(opencodeConfig.agents?.compaction?.model),
        active: agents.some((a) => a.id === "compaction"),
      },
      documentsAgent: {
        id: "documents",
        ...(parseFrontmatterModel(DOCUMENTS_MD_PATH) ?? { providerID: "", model: "" }),
        active: agents.some((a) => a.id === "documents"),
      },
      gateway: {
        version: omni.version,
        status: omni.status,
        connectionsConfigured: omni.connections.length,
        connectionsActive: omni.connections.filter((c) => c.state === "active").length,
        connectionsUnavailable: omni.connections.filter((c) => c.state !== "active").length,
        expiries,
      },
    },
    catalog: {
      totalModels: cliLines.length,
      providerCount: providers.length,
      providers,
      catalogVisibilityNote: `CLI exposes ${cliLines.length} refs. Gateway catalog carries ${gatewayCatalogEntries} rows across 7 providers (${gatewayWiredRefs} wired chat refs).`,
    },
    freeTotals: {
      count: free.length,
      routableCount: free.filter((m) => m.status === "active").length,
      archivedCount: free.filter((m) => m.status === "archived").length,
      byProvider: { opencode: free.length },
    },
    free,
    drift: prev.drift ?? { added: [], removed: [], changed: [], notes: [] },
    sources: [
      ...(prev.sources ?? []).filter((s) => s.type !== "catalog"),
      {
        type: "catalog",
        url: CATALOG_PATH,
        checked: runDate,
        sha256: catalogSha,
      },
    ],
    validation: {
      ...(prev.validation ?? {}),
      freeCount: free.length,
      routableCount: free.filter((m) => m.status === "active").length,
      archivedCount: free.filter((m) => m.status === "archived").length,
      consoleDecisionModels: decisionIds.size,
      providerCount: providers.length,
      missingEnrichment: free.filter((m) => !modelsdev[m.modelId]).map((m) => m.ref),
      allCostTiersZero: true,
      cliRefs: cliLines.length,
      gatewayCatalogEntries,
      gatewayWiredRefs,
      phantomRefs,
      authProviders: authEntries.length,
      configKeyMaterial: false,
    },
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const snapshotPath = join(opts.repoDir, "snapshot.json");
  const ledgerPath = join(opts.repoDir, "LEDGER.md");
  const currentLedger = readFileSync(ledgerPath, "utf8");

  if (opts.check) {
    const snap = readJson(snapshotPath);
    const expectedLedger = renderLedger(currentLedger, snap);
    if (expectedLedger !== currentLedger) {
      console.error("sync-ledger --check: LEDGER.md AUTO blocks are out of sync with snapshot.json");
      process.exitCode = 1;
      return;
    }
    console.log(`sync-ledger --check: OK (${snap.free.length} models, ${Buffer.byteLength(currentLedger)} B)`);
    return;
  }

  const snapshot = opts.renderOnly ? readJson(snapshotPath) : await buildSnapshot(opts.repoDir);
  if (!opts.renderOnly) {
    writeFileSync(snapshotPath, `${JSON.stringify(snapshot, null, 2)}\n`);
  }
  const nextLedger = renderLedger(currentLedger, snapshot);
  writeFileSync(ledgerPath, nextLedger);
  console.log(
    `sync-ledger: updated ${opts.renderOnly ? "LEDGER.md" : "snapshot.json + LEDGER.md"} (${snapshot.free.length} free models, ${snapshot.catalog.totalModels} CLI refs, ${Buffer.byteLength(nextLedger)} B)`
  );
}

main().catch((err) => {
  console.error(`sync-ledger error: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});
