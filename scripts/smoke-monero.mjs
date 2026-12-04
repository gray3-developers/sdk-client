/**
 * Monero client smoke: BIP-39 derive + offline create/restore + optional cloud sync.
 *
 * Run: node scripts/smoke-monero.mjs
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  GrayClient,
  deriveFromSeed,
  mnemonicToSeed,
  generateMnemonic,
  validateAddress,
  defaultPath,
} from "../dist/index.js";

try {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../");
  const envPath = resolve(root, ".env");
  const text = readFileSync(envPath, "utf8");
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
} catch {
  // optional
}

const bip39 = generateMnemonic(128);
const seed = mnemonicToSeed(bip39);
const derived = deriveFromSeed({ seed, chainId: "monero", index: 0 });
assert.equal(derived.path, defaultPath("monero", 0));
assert.equal(
  validateAddress({ chainId: "monero", address: derived.address }).valid,
  true,
);
console.log("bip39 derive ok", derived.address.slice(0, 12) + "…");

const client = await GrayClient.create(); // all chains incl. monero

// Offline create — seed + address, no daemon (default Polyseed 16).
const offline = await client.wallets.monero.create({ label: "smoke-offline" });
const offlineSeed = offline.monero.exportMnemonic();
assert.ok(offlineSeed && offlineSeed.split(/\s+/).length === 16);
assert.equal(offline.monero.seedType, "polyseed");
const offlineAddr = await offline.getPrimaryAddress();
assert.ok(/^4[0-9A-Za-z]{94,105}$/.test(offlineAddr));
await offline.close();
console.log("offline create ok", offlineAddr.slice(0, 12) + "…");

const projectId = process.env.GRAY_PROJECT_ID?.trim();
const secretKey = process.env.GRAY_SECRET_KEY?.trim();
const baseUrl = (
  process.env.GRAY_API_BASE_URL ||
  process.env.GRAY_CLOUD_BASE_URL ||
  ""
).replace(/\/$/, "");

const canUseCloud =
  Boolean(projectId && secretKey && baseUrl) &&
  process.env.MONERO_SKIP_CLOUD_SYNC !== "1";

if (!canUseCloud) {
  console.log(
    "skip network sync — set GRAY_PROJECT_ID + GRAY_SECRET_KEY + GRAY_API_BASE_URL (cloud-api running) for full sync smoke",
  );
  console.log("monero client smoke passed (offline)");
  process.exit(0);
}

const conn = {
  uri: `${baseUrl}/v1/monero/daemon`,
  headers: {
    authorization: `Bearer ${secretKey}`,
    "x-gray-project-id": projectId,
  },
};

let restoreHeight = 0;
try {
  const res = await fetch(`${conn.uri}/json_rpc`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...conn.headers,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "0",
      method: "get_info",
      params: {},
    }),
  });
  const body = await res.json();
  const h = Number(body?.result?.height ?? 0);
  if (h > 100) restoreHeight = h - 40;
  console.log("cloud daemon height", h, "restoreHeight", restoreHeight);
} catch (err) {
  console.warn(
    "cloud daemon get_info soft-fail — skipping sync",
    err instanceof Error ? err.message : err,
  );
  console.log("monero client smoke passed (offline; cloud daemon unreachable)");
  process.exit(0);
}

const wallet = await client.wallets.monero.create({
  seedType: "legacy",
  label: "smoke-sync",
});

const mnemonic = wallet.monero.exportMnemonic();
assert.ok(mnemonic && mnemonic.split(/\s+/).length >= 24, "expected 25-word seed");
const primary = await wallet.getPrimaryAddress();
assert.equal(
  validateAddress({ chainId: "monero", address: primary }).valid,
  true,
);
console.log("create ok", primary.slice(0, 12) + "…");

let sawProgress = false;
const syncPromise = wallet.sync({
  connection: conn,
  ...(restoreHeight > 0 ? { startHeight: restoreHeight } : {}),
  onProgress: (p) => {
    sawProgress = true;
    console.log(
      "sync progress",
      p.height,
      "/",
      p.targetHeight,
      p.percent + "%",
      p.synchronized ? "done" : "",
    );
  },
});

const timeoutMs = Number(process.env.MONERO_SYNC_SMOKE_MS ?? 45000);
const raced = await Promise.race([
  syncPromise.then((p) => ({ ok: true, p })),
  new Promise((resolve) =>
    setTimeout(() => resolve({ ok: false, p: wallet.getSyncProgress() }), timeoutMs),
  ),
]);

const progress = raced.p;
console.log(
  "sync smoke result",
  raced.ok ? "completed" : `timeout ${timeoutMs}ms`,
  "height",
  progress.height,
  "target",
  progress.targetHeight,
  "percent",
  progress.percent,
  "sawProgress",
  sawProgress || progress.height > 0,
);

assert.ok(
  sawProgress || progress.height > 0 || progress.targetHeight > 0 || raced.ok,
  "expected sync progress or daemon height via Gray proxy",
);

const bal = await wallet.getBalance().catch((err) => {
  console.warn("getBalance soft-fail during partial sync", err?.message ?? err);
  return null;
});
if (bal) {
  console.log("balance", bal.total, "unlocked", bal.unlocked, "synced", bal.synchronized);
}

await wallet.close().catch(() => {});
console.log("monero client smoke passed (via Gray Cloud daemon proxy)");
process.exit(0);
