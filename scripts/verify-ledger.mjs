#!/usr/bin/env node
// verify-ledger.mjs — enforce V1-V13 ledger, config, symlink, secret, and expiry invariants.
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_REPO_DIR = resolve(SCRIPT_DIR, "..");
const CATALOG_PATH = process.env.FM_CATALOG ?? "/usr/local/share/fm/catalog.json";
const OPENCODE_JSON_PATH = process.env.OPENCODE_CONFIG ?? "/home/amol/.config/opencode/opencode.json";
const MODEL_ROUTING_PATH = "/home/amol/.config/opencode/MODEL_ROUTING.md";
const DOCS_AMOL = "/home/amol/.config/opencode/agents/documents.md";
const DOCS_ROOT = "/root/.config/opencode/agents/documents.md";
const ROOT_LEDGER = "/LEDGER.md";
const SYNC_MJS = "/usr/local/share/fm/sync.mjs";
const MAX_LEDGER_BYTES = 15 * 1024; // 15 KB

const SECRET_PATTERNS = [
  { name: "sk-token", re: /\bsk-[A-Za-z0-9_-]{16,}\b/ },
  { name: "google-api-key", re: /\bAIza[0-9A-Za-z_-]{20,}\b/ },
  { name: "groq-key", re: /\bgsk_[A-Za-z0-9]{20,}\b/ },
  { name: "github-pat", re: /\bghp_[A-Za-z0-9]{20,}\b/ },
  { name: "slack-token", re: /\bxox[baprs]-[A-Za-z0-9-]{16,}\b/ },
  { name: "bearer-sk", re: /Bearer\s+sk-[A-Za-z0-9_-]{12,}/ },
];

function parseArgs(argv) {
  let repoDir = DEFAULT_REPO_DIR;
  let quiet = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--repo" && i + 1 < argv.length) repoDir = resolve(argv[++i]);
    else if (argv[i] === "--quiet") quiet = true;
    else if (argv[i] === "-h" || argv[i] === "--help") {
      console.log("Usage: verify-ledger.mjs [--repo <dir>] [--quiet]");
      process.exit(0);
    } else throw new Error(`Unknown arg: ${argv[i]}`);
  }
  return { repoDir, quiet };
}

function section(text, headingStart) {
  const re = new RegExp(`^${headingStart.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}.*$`, "m");
  const m = re.exec(text);
  if (!m) return "";
  const rest = text.slice(m.index + m[0].length);
  const next = /^##\s+/m.exec(rest);
  return next ? rest.slice(0, next.index) : rest;
}

function extractAuto(text, name) {
  const begin = `<!-- BEGIN AUTO:${name} -->`;
  const end = `<!-- END AUTO:${name} -->`;
  const s = text.indexOf(begin);
  const e = text.indexOf(end);
  if (s < 0 || e < 0 || e < s) return null;
  return text.slice(s + begin.length, e).trim();
}

function collectRepoFiles(dir, out = []) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === ".git" || ent.name === "node_modules") continue;
    const full = join(dir, ent.name);
    if (ent.isDirectory()) collectRepoFiles(full, out);
    else if (ent.isFile()) out.push(full);
  }
  return out;
}

function isLocalOfflineRef(ref) {
  return /^(?:ornith|lfm3)\//.test(ref);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const { repoDir } = opts;
  const failures = [];
  const alerts = [];
  const passes = [];

  const check = (id, cond, detail) => {
    if (cond) passes.push(`${id}: ${detail}`);
    else failures.push(`${id}: ${detail}`);
  };

  const ledgerPath = join(repoDir, "LEDGER.md");
  const snapshotPath = join(repoDir, "snapshot.json");
  const changelogPath = join(repoDir, "CHANGELOG.md");
  const historyDir = join(repoDir, "history");

  // V1: valid JSON & count parity
  let snapshot;
  let historyValid = true;
  try {
    snapshot = JSON.parse(readFileSync(snapshotPath, "utf8"));
  } catch (e) {
    failures.push(`V1: invalid snapshot.json (${e.message})`);
    snapshot = null;
  }
  if (existsSync(historyDir)) {
    for (const f of readdirSync(historyDir).filter((n) => n.endsWith(".json"))) {
      try {
        JSON.parse(readFileSync(join(historyDir, f), "utf8"));
      } catch (e) {
        historyValid = false;
        failures.push(`V1: invalid history/${f} (${e.message})`);
      }
    }
  }
  const ledger = readFileSync(ledgerPath, "utf8");
  const invBlock = extractAuto(ledger, "inventory") ?? "";
  const cardsBlock = extractAuto(ledger, "cards") ?? "";
  const invRows = invBlock.split(/\r?\n/).filter((l) => l.startsWith("| `opencode/"));
  const cardRows = cardsBlock.split(/\r?\n/).filter((l) => l.startsWith("- **opencode/") || l.startsWith("### opencode/"));
  if (snapshot && historyValid) {
    const ok = snapshot.free.length === snapshot.freeTotals.count &&
      invRows.length === snapshot.free.length &&
      cardRows.length === snapshot.free.length;
    check("V1", ok, `JSON valid; count=${snapshot.free.length}, inventory=${invRows.length}, cards=${cardRows.length}`);
  }

  // Live CLI & catalog
  const cliLines = execFileSync("opencode", ["models"], { encoding: "utf8", timeout: 30000 })
    .split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const cliSet = new Set(cliLines);
  const debugAgents = JSON.parse(execFileSync("opencode", ["debug", "agents"], { encoding: "utf8", timeout: 30000 }));
  const catalog = JSON.parse(readFileSync(CATALOG_PATH, "utf8"));
  const opencodeCfg = JSON.parse(readFileSync(OPENCODE_JSON_PATH, "utf8"));

  // V2: shortlist, opencode.json, documents.md refs exist in opencode models + zero-price + documents symlink
  const shortlistSec = section(ledger, "## 3.");
  const shortlistRows = shortlistSec.split(/\r?\n/).filter((l) => l.startsWith("| ") && !l.startsWith("| Class") && !l.startsWith("| :---"));
  const shortlistRefs = [];
  for (const row of shortlistRows) {
    const cols = row.split("|").map((c) => c.trim());
    const m = /`([^`]+)`/.exec(cols[2] ?? "");
    if (m) shortlistRefs.push(m[1]);
  }
  const configRefs = [
    opencodeCfg.model,
    opencodeCfg.small_model,
    ...Object.values(opencodeCfg.agents ?? {}).map((a) => a?.model).filter(Boolean),
  ];
  const docsText = readFileSync(DOCS_AMOL, "utf8");
  const docsMatch = /^model:\s*(\S+)/m.exec(docsText);
  if (docsMatch) configRefs.push(docsMatch[1]);

  const missingRefs = [...new Set([...shortlistRefs, ...configRefs])]
    .filter((r) => !isLocalOfflineRef(r) && !cliSet.has(r));

  const nonZeroConsole = shortlistRefs.filter((r) => {
    const [prov, ...rest] = r.split("/");
    if (!prov.startsWith("opencode")) return false;
    const id = rest.join("/");
    const acc = catalog.console?.accounts?.[prov];
    const row = acc?.models?.find((m) => m.id === id);
    return !row || row.free !== true;
  });

  const docsIsSymlink = lstatSync(DOCS_ROOT).isSymbolicLink() && realpathSync(DOCS_ROOT) === realpathSync(DOCS_AMOL);
  check("V2", missingRefs.length === 0 && nonZeroConsole.length === 0 && docsIsSymlink,
    `refs checked=${shortlistRefs.length + configRefs.length}, missing=${missingRefs.join(",") || "none"}, nonFreeConsole=${nonZeroConsole.join(",") || "none"}, docsSymlink=${docsIsSymlink}`);

  // V3: AUTO parity with snapshot.json + Big Pickle consistency
  let autoParity = false;
  try {
    execFileSync("node", [join(repoDir, "scripts/sync-ledger.mjs"), "--check", "--repo", repoDir], { stdio: "pipe" });
    autoParity = true;
  } catch {
    autoParity = false;
  }
  const bigPickleSnap = snapshot?.free?.find((m) => m.modelId === "big-pickle");
  const archiveSec = section(ledger, "## 7.");
  const bigPickleOk = Boolean(bigPickleSnap && bigPickleSnap.status === "archived" &&
    snapshot.freeTotals.routableCount + snapshot.freeTotals.archivedCount === snapshot.freeTotals.count &&
    archiveSec.includes("opencode/big-pickle"));
  check("V3", autoParity && bigPickleOk, `AUTO parity=${autoParity}, big-pickle consistency=${bigPickleOk}`);

  // V4: 4 AUTO marker pairs intact
  const markers = ["inventory", "cards", "devices", "stats"];
  const markersOk = markers.every((name) => {
    const bCount = ledger.split(`<!-- BEGIN AUTO:${name} -->`).length - 1;
    const eCount = ledger.split(`<!-- END AUTO:${name} -->`).length - 1;
    return bCount === 1 && eCount === 1 && extractAuto(ledger, name) !== null;
  });
  check("V4", markersOk, `4 AUTO marker pairs (${markers.join(", ")})`);

  // V5: Changelog, catalog.providers math, hy4 openWeights, hostVariants rejects, host.agents
  const changelog = readFileSync(changelogPath, "utf8");
  const hasChangelog = Boolean(snapshot?.runDate && new RegExp(`^##\\s+${snapshot.runDate}\\b`, "m").test(changelog));
  const provSum = (snapshot?.catalog?.providers ?? []).reduce((s, p) => s + p.models, 0);
  const mathOk = snapshot && provSum === snapshot.catalog.totalModels;
  const hy4 = snapshot?.free?.find((m) => m.modelId === "hy4-flash-free");
  const hy4Ok = Boolean(hy4 && hy4.openWeights === true);
  const rejectsOk = ["nemotron-3.5-super-vl-free", "seaglass-alpha-free"].every((id) => {
    const m = snapshot?.free?.find((x) => x.modelId === id);
    return m && Array.isArray(m.hostVariants) && m.hostVariants.length === 0;
  });
  const snapAgentIds = new Set((snapshot?.host?.agents ?? []).map((a) => a.id));
  const agentsOk = debugAgents.every((a) => snapAgentIds.has(a.id));
  check("V5", hasChangelog && mathOk && hy4Ok && rejectsOk && agentsOk,
    `changelog=${hasChangelog}, provSum=${provSum}/${snapshot?.catalog?.totalModels}, hy4OpenWeights=${hy4Ok}, rejectsVariants=${rejectsOk}, agents=${snapAgentIds.size}/${debugAgents.length}`);

  // V6: Zero hardcoded secrets scan
  const scanTargets = [...collectRepoFiles(repoDir), SYNC_MJS, OPENCODE_JSON_PATH];
  const secretHits = [];
  for (const file of scanTargets) {
    const content = readFileSync(file, "utf8");
    for (const pat of SECRET_PATTERNS) {
      if (pat.re.test(content)) secretHits.push(`${file} (${pat.name})`);
    }
  }
  check("V6", secretHits.length === 0, `scanned ${scanTargets.length} files, hits=${secretHits.join("; ") || "0"}`);

  // V7: Archive reasons + /LEDGER.md symlink parity
  const archiveRows = archiveSec.split(/\r?\n/).filter((l) => l.startsWith("| `"));
  const archiveReasonsOk = archiveRows.length > 0 && archiveRows.every((r) => {
    const cols = r.split("|").map((c) => c.trim());
    return Boolean(cols[2]);
  });
  const rootStat = lstatSync(ROOT_LEDGER);
  const canonicalLedger = "/.agents/free-models-ledger/LEDGER.md";
  const symlinkOk = rootStat.isSymbolicLink() && realpathSync(ROOT_LEDGER) === realpathSync(canonicalLedger);
  check("V7", archiveReasonsOk && symlinkOk, `archiveRows=${archiveRows.length}, /LEDGER.md symlink=${symlinkOk}`);

  // V8: Expiry tracking + alerts (cline, hy4, codex)
  const promoSec = section(ledger, "## 6.");
  const expiries = snapshot?.host?.gateway?.expiries ?? [];
  const allExpiriesListed = expiries.every((e) => promoSec.includes(e.provider) && promoSec.includes(e.expires));
  const hy4InShortlist = shortlistRefs.some((r) => r.includes("hy4-flash-free"));
  const hy4MarkedExpired = /hy4-flash-free.*expired\s+2026-11-30/i.test(promoSec);
  const clineRouted = [...shortlistRefs, ...configRefs].some((r) => r.startsWith("omni-cline/"));
  alerts.push("hy4-flash-free promotional window expired 2026-11-30 (removed from shortlist/priority)");
  for (const e of expiries) {
    if (e.provider === "cline") alerts.push(`omni-cline (${e.name}) expiry ${e.expires} (prev 2026-11-30 window) — excluded from routing`);
    else alerts.push(`${e.provider} (${e.name}) expires ${e.expires}`);
  }
  check("V8", allExpiriesListed && !hy4InShortlist && hy4MarkedExpired && !clineRouted,
    `expiriesListed=${allExpiriesListed}, hy4Expired=${hy4MarkedExpired && !hy4InShortlist}, clineExcluded=${!clineRouted}`);

  // V9: CLI totalModels count parity
  check("V9", snapshot && snapshot.catalog.totalModels === cliLines.length,
    `snapshot.totalModels=${snapshot?.catalog?.totalModels}, live opencode models=${cliLines.length}`);

  // V10: Three routed Console API prefixes carry equal free chat model counts
  const apiCounts = ["opencode-college", "opencode-personal", "opencode-ronaldo"].map((p) => ({
    p,
    cli: cliLines.filter((l) => l.startsWith(`${p}/`)).length,
    cat: (catalog.console?.accounts?.[p]?.models ?? []).filter((m) => m.free && m.type === "chat").length,
  }));
  const equalApi = apiCounts.every((x) => x.cli === apiCounts[0].cli && x.cat === apiCounts[0].cat && x.cli === x.cat);
  check("V10", equalApi, apiCounts.map((x) => `${x.p}=${x.cli}/${x.cat}`).join(" "));

  // V11: Gateway states + MODEL_ROUTING.md compaction parity (seaglass-alpha-free)
  const gwSec = section(ledger, "## 4.");
  const gwRows = gwSec.split(/\r?\n/).filter((l) => l.startsWith("| `"));
  const gwRowsOk = gwRows.length > 0 && gwRows.every((r) => {
    const cols = r.split("|").map((c) => c.trim());
    return Boolean(cols[3]) && Boolean(cols[4]);
  });
  const routingMd = readFileSync(MODEL_ROUTING_PATH, "utf8");
  const compactionLine = routingMd.split(/\r?\n/).find((l) => /compaction/i.test(l)) ?? "";
  const compactionOk = compactionLine.includes("opencode-college/seaglass-alpha-free") &&
    !/compaction.*beam-free/i.test(routingMd) &&
    !/Use variants only on.*Hy4/i.test(routingMd) &&
    opencodeCfg.agents?.compaction?.model === "opencode-college/seaglass-alpha-free";
  check("V11", gwRowsOk && compactionOk, `gwRows=${gwRows.length}, MODEL_ROUTING compaction=seaglass-alpha-free:${compactionOk}`);

  // V12: Connections (14) and model-exposing providers (7) recorded separately
  const sepOk = gwSec.includes("14 configured connections") && gwSec.includes("7 model-exposing providers") &&
    snapshot?.host?.gateway?.connectionsConfigured === 14;
  check("V12", sepOk, `connections=${snapshot?.host?.gateway?.connectionsConfigured}, providers=${(snapshot?.catalog?.providers ?? []).filter((p) => p.id.startsWith("omni-")).length}`);

  // V13: Gateway shortlist provenance + LEDGER.md < 15 KB
  const ledgerBytes = Buffer.byteLength(ledger, "utf8");
  const lunaProvenanceOk = Boolean(snapshot?.validation?.gatewayProbe) && ledger.includes("gpt-5.6-luna");
  check("V13", lunaProvenanceOk && ledgerBytes < MAX_LEDGER_BYTES,
    `gatewayProvenance=${lunaProvenanceOk}, LEDGER.md=${ledgerBytes} B (< ${MAX_LEDGER_BYTES} B)`);

  if (!opts.quiet) {
    for (const p of passes) console.log(`PASS ${p}`);
    for (const a of alerts) console.log(`ALERT ${a}`);
    for (const f of failures) console.error(`FAIL ${f}`);
  } else if (failures.length > 0) {
    for (const f of failures) console.error(`FAIL ${f}`);
  }

  if (failures.length > 0) process.exitCode = 1;
}

main();
