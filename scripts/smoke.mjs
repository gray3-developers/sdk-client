import assert from "node:assert/strict";
import {
  GrayClient,
  defaultPath,
  deriveFromSeed,
  ensurePolkadotCrypto,
  generateMnemonic,
  getEvmChainId,
  isValidAddress,
  mnemonicToSeed,
  isTestnetChain,
  getMainnetSibling,
  getTestnetSibling,
  validateAddress,
  validateMnemonic,
  gramWalletAddresses,
} from "../dist/index.js";
import { GRAY_CHAIN_IDS, TESTNET_CHAIN_IDS } from "@gray3/core";

await ensurePolkadotCrypto();

const mnemonic = generateMnemonic(128);
assert.equal(validateMnemonic(mnemonic), true);
const seed = mnemonicToSeed(mnemonic);

const families = new Map();
for (const chainId of GRAY_CHAIN_IDS) {
  const derived = deriveFromSeed({
    seed,
    chainId,
    index: 0,
    ...(chainId === "polkadot" || chainId === "bittensor" || chainId === "cardano"
      ? { mnemonic }
      : {}),
  });
  assert.ok(derived.address, `address for ${chainId}`);
  assert.equal(derived.path, defaultPath(chainId, 0));
  const check = validateAddress({ chainId, address: derived.address });
  assert.equal(
    check.valid,
    true,
    `derived address must validate on ${chainId}: ${derived.address} (${check.message})`,
  );
  assert.equal(isValidAddress({ chainId, address: derived.address }), true);
  families.set(derived.family, (families.get(derived.family) ?? 0) + 1);
}

assert.ok(families.get("evm") > 40);

const client = await GrayClient.create();
const wallet = await client.wallets.create({
  label: "Smoke",
});
assert.equal(wallet.accounts().length, 1);
const a0 = wallet.account(0);
assert.ok(a0.has("ethereum") && a0.has("solana") && a0.has("bitcoin") && a0.has("near") && a0.has("stellar") && a0.has("hedera") && a0.has("gram") && a0.has("polkadot") && a0.has("bittensor") && a0.has("cosmos") && a0.has("algorand") && a0.has("kaspa") && a0.has("filecoin") && a0.has("vechain") && a0.has("stacks") && a0.has("cardano") && a0.has("xrpl") && a0.has("monero"));
assert.equal(a0.address("stellar").startsWith("G"), true);
assert.equal(defaultPath("stellar", 0), "m/44'/148'/0'");
assert.equal(defaultPath("hedera", 0), "m/44'/3030'/0'/0/0");
assert.ok(/^0x[0-9a-fA-F]{40}$/.test(a0.address("hedera")));
assert.equal(validateAddress({ chainId: "hedera", address: "0.0.98" }).valid, true);
assert.equal(validateAddress({ chainId: "hedera", address: a0.address("hedera") }).valid, true);
assert.equal(defaultPath("gram", 0), "m/44'/607'/0'");
assert.ok(/^EQ[A-Za-z0-9_-]{46}$/.test(a0.address("gram")));
assert.equal(validateAddress({ chainId: "gram", address: a0.address("gram") }).valid, true);
assert.ok(a0.has("polkadot"));
assert.equal(defaultPath("polkadot", 0), "//0");
assert.ok(/^[1-9A-HJ-NP-Za-km-z]{46,49}$/.test(a0.address("polkadot")));
assert.equal(validateAddress({ chainId: "polkadot", address: a0.address("polkadot") }).valid, true);
assert.ok(a0.has("bittensor"));
assert.equal(defaultPath("bittensor", 0), "//0");
assert.ok(/^[1-9A-HJ-NP-Za-km-z]{46,49}$/.test(a0.address("bittensor")));
assert.equal(validateAddress({ chainId: "bittensor", address: a0.address("bittensor") }).valid, true);
assert.notEqual(a0.address("polkadot"), a0.address("bittensor"));
assert.ok(a0.has("cosmos"));
assert.equal(defaultPath("cosmos", 0), "m/44'/118'/0'/0/0");
assert.ok(/^cosmos1[0-9a-z]{38}$/.test(a0.address("cosmos")));
assert.equal(validateAddress({ chainId: "cosmos", address: a0.address("cosmos") }).valid, true);
assert.ok(a0.has("algorand"));
assert.equal(defaultPath("algorand", 0), "m/44'/283'/0'/0'/0'");
assert.ok(/^[A-Z2-7]{58}$/.test(a0.address("algorand")));
assert.equal(validateAddress({ chainId: "algorand", address: a0.address("algorand") }).valid, true);
assert.ok(a0.has("kaspa"));
assert.equal(defaultPath("kaspa", 0), "m/44'/111111'/0'/0/0");
assert.ok(/^kaspa:[a-z0-9]+$/.test(a0.address("kaspa")));
assert.equal(validateAddress({ chainId: "kaspa", address: a0.address("kaspa") }).valid, true);
assert.ok(a0.has("filecoin"));
assert.equal(defaultPath("filecoin", 0), "m/44'/461'/0'/0/0");
assert.ok(/^f1[a-z0-9]+$/.test(a0.address("filecoin")));
assert.equal(validateAddress({ chainId: "filecoin", address: a0.address("filecoin") }).valid, true);
assert.ok(a0.has("vechain"));
assert.equal(defaultPath("vechain", 0), "m/44'/818'/0'/0/0");
assert.ok(/^0x[0-9a-fA-F]{40}$/.test(a0.address("vechain")));
assert.equal(validateAddress({ chainId: "vechain", address: a0.address("vechain") }).valid, true);
assert.ok(a0.has("stacks"));
assert.equal(defaultPath("stacks", 0), "m/44'/5757'/0'/0/0");
assert.ok(/^SP[0-9A-Z]{38,40}$/.test(a0.address("stacks")));
assert.equal(validateAddress({ chainId: "stacks", address: a0.address("stacks") }).valid, true);
assert.ok(a0.has("cardano"));
assert.equal(defaultPath("cardano", 0), "m/1852'/1815'/0'/0/0");
assert.ok(/^addr1[0-9a-z]+$/.test(a0.address("cardano")));
assert.equal(validateAddress({ chainId: "cardano", address: a0.address("cardano") }).valid, true);
assert.ok(a0.has("xrpl"));
assert.equal(defaultPath("xrpl", 0), "m/44'/144'/0'/0/0");
assert.ok(/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(a0.address("xrpl")));
assert.equal(validateAddress({ chainId: "xrpl", address: a0.address("xrpl") }).valid, true);
assert.ok(a0.has("monero"));
assert.equal(defaultPath("monero", 0), "m/44'/128'/0'/0/0");
assert.ok(/^4[0-9A-Za-z]{94,105}$/.test(a0.address("monero")));
assert.equal(validateAddress({ chainId: "monero", address: a0.address("monero") }).valid, true);
assert.ok(a0.has("ecash"));
assert.equal(defaultPath("ecash", 0), "m/44'/899'/0'/0/0");
assert.ok(/^ecash:[qp][a-z0-9]+$/.test(a0.address("ecash")));
assert.equal(validateAddress({ chainId: "ecash", address: a0.address("ecash") }).valid, true);
assert.ok(a0.has("xdc"));
assert.equal(defaultPath("xdc", 0), "m/44'/60'/0'/0/0");
assert.ok(/^0x[0-9a-fA-F]{40}$/.test(a0.address("xdc")));
assert.equal(validateAddress({ chainId: "xdc", address: a0.address("xdc") }).valid, true);
assert.equal(a0.address("xdc"), a0.address("ethereum"));
assert.equal(getEvmChainId("xdc"), 50);
assert.ok(a0.has("fantom"));
assert.equal(defaultPath("fantom", 0), "m/44'/60'/0'/0/0");
assert.ok(/^0x[0-9a-fA-F]{40}$/.test(a0.address("fantom")));
assert.equal(validateAddress({ chainId: "fantom", address: a0.address("fantom") }).valid, true);
assert.equal(a0.address("fantom"), a0.address("ethereum"));
assert.equal(getEvmChainId("fantom"), 250);
assert.ok(a0.has("ethereumpow"));
assert.equal(defaultPath("ethereumpow", 0), "m/44'/60'/0'/0/0");
assert.ok(/^0x[0-9a-fA-F]{40}$/.test(a0.address("ethereumpow")));
assert.equal(validateAddress({ chainId: "ethereumpow", address: a0.address("ethereumpow") }).valid, true);
assert.equal(a0.address("ethereumpow"), a0.address("ethereum"));
assert.equal(getEvmChainId("ethereumpow"), 10001);
assert.ok(a0.has("pulsechain"));
assert.equal(defaultPath("pulsechain", 0), "m/44'/60'/0'/0/0");
assert.ok(/^0x[0-9a-fA-F]{40}$/.test(a0.address("pulsechain")));
assert.equal(validateAddress({ chainId: "pulsechain", address: a0.address("pulsechain") }).valid, true);
assert.equal(a0.address("pulsechain"), a0.address("ethereum"));
assert.equal(getEvmChainId("pulsechain"), 369);
const gramTypes = a0.address("gram", true);
assert.equal(gramTypes.length, 2);
assert.equal(gramTypes[0].type, "w5");
assert.equal(gramTypes[1].type, "v4r2");
assert.equal(gramTypes[0].address, a0.address("gram"));
assert.notEqual(gramTypes[0].address, gramTypes[1].address);
assert.ok(/^EQ/.test(gramTypes[1].address));
// Persisted allAddresses + portfolio query list
const gramRow = a0.addresses().find((c) => c.chainId === "gram");
assert.ok(gramRow?.allAddresses?.length === 2);
assert.deepEqual(
  a0.portfolioAddresses("gram"),
  [gramTypes[0].address, gramTypes[1].address],
);

const btcTypes = a0.address("bitcoin", true);
assert.equal(btcTypes.length, 4);
assert.deepEqual(
  btcTypes.map((t) => t.type),
  ["taproot", "native_segwit", "nested_segwit", "legacy"],
);
assert.ok(btcTypes[0].address.startsWith("bc1p"));
assert.ok(btcTypes[1].address.startsWith("bc1q"));
assert.equal(btcTypes[1].address, a0.address("bitcoin"));
assert.equal(a0.portfolioAddresses("bitcoin").length, 4);
assert.equal(a0.address("ethereum", true)[0].type, "default");

// Same seed → W5 default vs explicit V4R2
const gramW5 = deriveFromSeed({ seed, chainId: "gram", index: 0 });
const gramV4 = deriveFromSeed({
  seed,
  chainId: "gram",
  index: 0,
  gramWalletVersion: "v4r2",
});
assert.notEqual(gramW5.address, gramV4.address);
assert.equal(gramW5.address, gramWalletAddresses(gramW5.publicKey).w5);
assert.equal(gramV4.address, gramWalletAddresses(gramW5.publicKey).v4r2);
const MAINNET_IDS = GRAY_CHAIN_IDS.filter((id) => !isTestnetChain(id));
assert.equal(wallet.enabledChains.length, MAINNET_IDS.length);

const signed = await a0.signMessage("gray-client-smoke", "ethereum");
assert.ok(signed.signature.startsWith("0x"));
assert.equal(signed.address, a0.address("ethereum"));
assert.equal(signed.standard, "eip191");

const otherMnemonic = generateMnemonic(128);
const imported = await client.wallets.importMnemonic({
  mnemonic: otherMnemonic,
});
assert.ok(imported.account(0).has("ethereum"));
assert.equal(imported.enabledChains.length, MAINNET_IDS.length);

// Init allowlist — only those chains on new wallets
const locked = await GrayClient.create({
  chains: ["ethereum", "base", "solana"],
});
// chains is now a ChainsManager, use .ids for the effective allowlist
assert.deepEqual([...locked.chains.ids], ["ethereum", "base", "solana"]);
locked.chains.add("polygon");
assert.ok(locked.chains.ids.includes("polygon"));
locked.chains.add(["arbitrum", "optimism"]);
assert.ok(locked.chains.ids.includes("arbitrum"));
locked.chains.remove("solana");
assert.ok(!locked.chains.ids.includes("solana"));
locked.chains.remove(["base"]);
assert.ok(!locked.chains.ids.includes("base"));

// Init allowlist — only those chains on new wallets
const locked2 = await GrayClient.create({
  chains: ["ethereum", "base", "solana"],
});
assert.deepEqual([...locked2.chains.ids], ["ethereum", "base", "solana"]);
const slim = await locked2.wallets.create({ label: "Slim" });
assert.deepEqual(slim.enabledChains, ["ethereum", "base", "solana"]);
assert.ok(slim.account(0).has("ethereum") && slim.account(0).has("solana"));
assert.equal(slim.account(0).has("bitcoin"), false);
const det = locked2.detectAddress(slim.account(0).address("ethereum"));
assert.ok(det.matches.some((m) => m.family === "evm"));
assert.ok(
  det.matches.every((m) =>
    m.chainIds.every((id) => ["ethereum", "base", "solana"].includes(id)),
  ),
);

// Duplicate seed → conflict with wallet id + label
let dupMnemonic = false;
try {
  await client.wallets.importMnemonic({ mnemonic: otherMnemonic });
} catch (e) {
  dupMnemonic = e?.code === "conflict";
  assert.ok(e.message.includes("already imported"));
  assert.ok(e.message.includes(imported.id));
}
assert.equal(dupMnemonic, true);
const [foundMn] = await client.wallets.findMnemonic(otherMnemonic);
assert.equal(foundMn?.id, imported.id);
assert.equal(foundMn?.label, imported.label);

const custom = await client.wallets.create({
  paths: {
    evm: "m/44'/60'/0'/0/9",
    bitcoin: "m/84'/0'/0'/0/0",
    litecoin: "m/84'/2'/0'/0/0",
    solana: "m/44'/501'/0'/0'",
    near: "m/44'/397'/0'",
  },
});
assert.equal(custom.paths.evm, "m/44'/60'/0'/0/9");
assert.equal(custom.account(0).path("evm"), "m/44'/60'/0'/0/9");
assert.equal(custom.account(0).path("bitcoin"), "m/84'/0'/0'/0/0");
assert.equal(custom.account(0).path("litecoin"), "m/84'/2'/0'/0/0");
assert.equal(custom.account(0).path("solana"), "m/44'/501'/0'/0'");
assert.equal(custom.account(0).path("near"), "m/44'/397'/0'");
assert.ok(/^[0-9a-f]{64}$/.test(custom.account(0).address("near")));

custom.addAccount({ label: "Account 2" });
assert.equal(custom.account(1).has("ethereum"), false);
assert.equal(custom.account(1).has("bitcoin"), false);
assert.equal(custom.account(1).has("litecoin"), false);
assert.equal(custom.account(1).has("solana"), false);
assert.ok(custom.account(1).has("tron")); // no custom path → still on Account 2


let badPaths = false;
try {
  await client.wallets.create({
    paths: { utxo: "m/84'/0'/0'/0/0" },
  });
} catch {
  badPaths = true;
}
assert.equal(badPaths, true);

badPaths = false;
try {
  await client.wallets.create({
    paths: { ethereum: "m/44'/60'/0'/0/0" },
  });
} catch {
  badPaths = true;
}
assert.equal(badPaths, true);

const a0ui = custom.account(0);
a0ui.setActiveChain("all");
const allActive = a0ui.activeChain();
assert.ok(Array.isArray(allActive));
assert.ok(allActive.includes("ethereum"));
a0ui.setActiveChain("bitcoin");
assert.equal(a0ui.activeChain(), "bitcoin");

const watchAddr = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";
const watch = await client.wallets.watch({
  family: "evm",
  address: watchAddr,
  label: "Watch",
});
assert.equal(watch.kind, "watch");
assert.equal(
  watch.account(0).address("evm").toLowerCase(),
  watchAddr.toLowerCase(),
);
assert.ok(watch.account(0).has("base"));
let threw = false;
try {
  watch.account(0).exportPrivateKey("evm");
} catch {
  threw = true;
}
assert.equal(threw, true);

// Duplicate watch / address on same chains → conflict
let dupWatch = false;
try {
  await client.wallets.watch({ family: "evm", address: watchAddr });
} catch (e) {
  dupWatch = e?.code === "conflict";
  assert.ok(e.message.includes(watch.id));
}
assert.equal(dupWatch, true);

// Private key that already exists on a mnemonic wallet → conflict
let dupFromSeed = false;
try {
  await client.wallets.importPrivateKey({
    privateKey: custom.account(0).exportPrivateKey("evm"),
    family: "evm",
  });
} catch (e) {
  dupFromSeed = e?.code === "conflict";
  assert.ok(e.message.includes(custom.id));
}
assert.equal(dupFromSeed, true);

// Fresh random private key (not from any HD wallet)
const { randomBytes } = await import("node:crypto");
const freshPk =
  "0x" + Buffer.from(randomBytes(32)).toString("hex");
const pkWallet = await client.wallets.importPrivateKey({
  privateKey: freshPk,
  family: "evm",
  label: "PK-Main",
});
let dupPk = false;
try {
  await client.wallets.importPrivateKey({
    privateKey: freshPk,
    family: "evm",
  });
} catch (e) {
  dupPk = e?.code === "conflict";
  assert.ok(e.message.includes(pkWallet.id));
  assert.ok(e.message.includes("PK-Main"));
}
assert.equal(dupPk, true);
const [foundPk] = await client.wallets.findPrivateKey(freshPk, {
  family: "evm",
});
assert.equal(foundPk?.id, pkWallet.id);
assert.ok(foundPk?.chains.includes("ethereum"));

// Same PK on a different family is OK
const pkSol = await client.wallets.importPrivateKey({
  privateKey: freshPk,
  family: "solana",
  chainId: "solana",
  label: "PK-Sol",
});
assert.equal(pkSol.kind, "private_key");

const { detectAddress, detectPrivateKey, normalizeAddress } = await import(
  "../dist/index.js"
);
const ethAddr = a0.address("ethereum");
const detAddr = detectAddress(ethAddr);
assert.equal(detAddr.matches[0]?.family, "evm");
assert.equal(
  detAddr.normalized,
  normalizeAddress({ chainId: "ethereum", address: ethAddr }),
);
const detTron = detectAddress("TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t");
assert.equal(detTron.matches[0]?.family, "tron");
assert.equal(detTron.matches[0]?.chainIds[0], "tron");
const detBtc = detectAddress(a0.address("bitcoin"));
assert.equal(detBtc.matches[0]?.family, "utxo");
assert.equal(detBtc.matches[0]?.chainIds[0], "bitcoin");
const detLtc = detectAddress(
  "ltc1qn95uqm8704dnwkl8p0s0ff9ae6ls7pdj3vppjc",
);
assert.equal(detLtc.matches[0]?.chainIds[0], "litecoin");

const pk = custom.account(0).exportPrivateKey("evm");
const detPk = detectPrivateKey(pk);
assert.ok(detPk.candidates.some((c) => c.family === "evm"));
assert.ok(detPk.candidates.some((c) => c.family === "tron"));

assert.equal(
  isValidAddress({
    chainId: "tron",
    address: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
  }),
  true,
);
assert.equal(
  normalizeAddress({
    chainId: "ethereum",
    address: ethAddr.toLowerCase(),
  }),
  ethAddr,
);

// EVM chain IDs — mainnets
assert.equal(getEvmChainId("ethereum"), 1);
assert.equal(getEvmChainId("base"), 8453);

// EVM chain IDs — testnets (separate chain IDs)
assert.equal(getEvmChainId("ethereum-sepolia"), 11155111);
assert.equal(getEvmChainId("polygon-amoy"), 80002);
assert.equal(getEvmChainId("base-sepolia"), 84532);

// Testnet helpers
assert.equal(isTestnetChain("ethereum-sepolia"), true);
assert.equal(isTestnetChain("ethereum"), false);
assert.equal(isTestnetChain("near"), false);
assert.equal(getMainnetSibling("ethereum-sepolia"), "ethereum");
assert.equal(getMainnetSibling("polygon-amoy"), "polygon");
assert.equal(getTestnetSibling("ethereum"), "ethereum-sepolia");
assert.equal(getTestnetSibling("near"), undefined);
assert.equal(getTestnetSibling("bitcoin"), undefined);

// Count testnet chains
assert.ok(TESTNET_CHAIN_IDS.length > 40, "Should have many testnet chains");
assert.ok(TESTNET_CHAIN_IDS.includes("ethereum-sepolia"));
assert.ok(TESTNET_CHAIN_IDS.includes("solana-devnet"));

// Custom chains
const withCustom = await GrayClient.create({
  chains: ["ethereum", "base"],
  customChains: [
    {
      id: "my-sonic-fork",
      name: "Sonic Fork",
      family: "evm",
      native: { symbol: "S", name: "Sonic", decimals: 18 },
      explorer: { url: "https://sonic-fork.example.com" },
      rpcUrl: "https://rpc.sonic-fork.example.com",
      evmChainId: 14601,
      isTestnet: true,
      mainnetId: "sonic",
    },
  ],
});
// ids includes Gray + custom chains
assert.deepEqual([...withCustom.chains.ids], [
  "ethereum",
  "base",
  "my-sonic-fork",
]);
// list() includes both
const chainList = withCustom.chains.list();
assert.ok(chainList.some((c) => c.id === "ethereum"));
assert.ok(chainList.some((c) => c.id === "my-sonic-fork"));
const customChain = chainList.find((c) => c.id === "my-sonic-fork");
assert.equal(customChain?.isCustom, true);
assert.equal(customChain?.evmChainId, 14601);
assert.equal(customChain?.rpcUrl, "https://rpc.sonic-fork.example.com");

// Add custom chain later
const added = withCustom.chains.addCustom({
  id: "another-chain",
  name: "Another",
  family: "evm",
  native: { symbol: "A", name: "Another", decimals: 18 },
  explorer: { url: "https://another.example.com" },
  rpcUrl: "https://rpc.another.example.com",
  evmChainId: 99999,
});
assert.equal(added.id, "another-chain");
assert.equal(added.isCustom, true);
assert.ok(withCustom.chains.ids.includes("another-chain"));

// Remove custom chain
const removed = withCustom.chains.removeCustom("another-chain");
assert.equal(removed, true);
assert.ok(!withCustom.chains.ids.includes("another-chain"));

// Can't remove Gray chain
const notRemoved = withCustom.chains.removeCustom("ethereum");
assert.equal(notRemoved, false);

// Custom chain collision with Gray catalog rejected
let collision = false;
try {
  withCustom.chains.addCustom({
    id: "ethereum", // collides!
    name: "Fake ETH",
    family: "evm",
    native: { symbol: "ETH", name: "Ether", decimals: 18 },
    explorer: { url: "https://fake.com" },
    rpcUrl: "https://fake.com",
    evmChainId: 1,
  });
} catch (e) {
  collision = e?.code === "invalid_argument";
  assert.ok(e.message.includes("collides"));
}
assert.equal(collision, true);

// Non-EVM custom chains are rejected
let nonEvm = false;
try {
  withCustom.chains.addCustom({
    id: "my-solana",
    name: "My Solana",
    family: "solana", // not supported yet
    native: { symbol: "SOL", name: "Solana", decimals: 9 },
    explorer: { url: "https://solana.example.com" },
    rpcUrl: "https://rpc.solana.example.com",
    evmChainId: 0,
  });
} catch (e) {
  nonEvm = e?.code === "unsupported_capability";
}
assert.equal(nonEvm, true);

console.log(
  `@gray3/client smoke ok — derived+validated ${GRAY_CHAIN_IDS.length} chains (${TESTNET_CHAIN_IDS.length} testnets) across ${families.size} families + custom chains`,
);
