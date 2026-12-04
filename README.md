# @gray3/client

Self-custody multichain wallet SDK for Gray. Keys are derived and used locally;
nothing secret leaves the process. Pair it with
[`@gray3/keystore`](https://www.npmjs.com/package/@gray3/keystore) for encrypted
persistence and [`@gray3/cloud`](https://www.npmjs.com/package/@gray3/cloud) for
balances, transaction prepare and broadcast.

- BIP-39 HD wallets across 22 chain families, private-key and watch-only wallets
- Native Monero wallets (Polyseed / legacy 25-word)
- Local signing of Gray Cloud prepared transactions, with payload verification
- Standard message signing (EIP-191, TIP-191, ADR-036, BIP-137, NEP-413, …)

Full documentation: <https://docs.gray3.io> · this package: <https://docs.gray3.io/sdks/overview/install>

## Install

```sh
npm install @gray3/client @gray3/keystore
```

`@gray3/core` is installed automatically. `@gray3/keystore` is the recommended encrypted storage for wallets; your platform may need one more package (SQLite driver, polyfills): see [Platforms](https://docs.gray3.io/sdks/platforms/overview).

ESM only. Runs on Node.js 20+, in browsers (Vite, Next.js client components,
Chrome extensions) and on React Native / Expo — see [Platforms](#platforms).

## Quick start

```js
import { GrayClient } from "@gray3/client";
import { GrayKeystore } from "@gray3/keystore";

const storage = await GrayKeystore.create({
  sqlite: { path: "./gray-wallets.db" },
  password: pin,
});
const client = await GrayClient.create({ storage });

const wallet = await client.wallets.create({ label: "Main", password: pin });
wallet.account(0).address("ethereum");
wallet.account(0).address("bitcoin"); // bc1q… (BIP-84)

// next launch
const [meta] = await client.wallets.list();
const again = await client.wallets.open(meta.id, { password: pin });

client.lock(); // zeroizes in-memory keys and locks the keystore
```

Every call that touches secrets takes the keystore `password`; the client
verifies it against the keystore even when the keystore is already unlocked.

## Platforms

Keys are derived, stored and used on the device on every platform. The package
`exports` pick the build: `react-native` → `dist/index.native.js`, `browser` /
`worker` → `dist/index.browser.js`, `node` / `import` → `dist/index.js`. Bundlers
(Metro, Vite, webpack 5, Next.js, esbuild) select it automatically.

| Family | Node.js | Browser / extension | React Native (Hermes) |
|--------|---------|---------------------|-----------------------|
| EVM, Tron, Solana, Sui, Aptos, Movement, NEAR, Stellar, Algorand, Cosmos, Hedera, Filecoin, VeChain, Stacks, XRPL, Cardano, UTXO (Bitcoin, Litecoin, Dogecoin, Dash, Bitcoin Cash) | ✅ | ✅ | ✅ |
| Polkadot, Bittensor | ✅ | ✅ (WebAssembly; extensions need CSP `'wasm-unsafe-eval'`) | ✅ (asm.js build — slower first init) |
| Gram (TON) | ✅ | ✅ — signing needs a global `Buffer` | addresses ✅ · signing after `configureTon()` (below) |
| Kaspa | ✅ | addresses ✅ · signing ❌ | addresses ✅ · signing ❌ |
| Monero | ✅ keys + wallet sync / transfers | keys, addresses ✅ · wallet sync after `configureMonero()` | keys, addresses ✅ · wallet sync ❌ |

"Addresses" covers derivation, key import and address validation; signing
covers `signPreparedTransaction` and `signMessage` where the family has them
(UTXO prepared signing and Monero cloud prepare are unsupported everywhere).
Query it at runtime — unsupported combinations throw `GrayError`
`unsupported_capability`:

```js
import { getPlatformSupport, chainSupportsPlatform, currentPlatform } from "@gray3/client";

currentPlatform(); // "node" | "browser" | "react-native"
getPlatformSupport().kaspa; // { derive: true, sign: false, wallet: true, requires: [], note: "…" }
chainSupportsPlatform("kaspa", "react-native", "sign"); // false
```

Every platform needs `crypto.getRandomValues`, `TextEncoder` and `TextDecoder`;
`GrayClient.create` checks them and throws `unsupported_capability` naming the
missing one. The SDK does not need a global `Buffer` except for Gram signing.

### Node.js

Node.js 20 or later; nothing else to configure. Kaspa signing (kaspa-wasm32-sdk)
and Monero wallets (monero-ts) load on first use.

### Expo / React Native

Expo SDK 51+ / React Native 0.74+ with Hermes.

```sh
npx expo install expo-sqlite react-native-get-random-values
npm install @gray3/client @gray3/keystore
```

Create `polyfills.js` and import it **before anything that imports `@gray3/*`**:

```js
// polyfills.js
import "react-native-get-random-values"; // crypto.getRandomValues — must be first
// Only if GrayClient.create reports TextDecoder missing (bare React Native):
// import "fast-text-encoding";
```

```js
// index.js — with expo-router set "main": "index.js" in package.json
import "./polyfills";
import "expo-router/entry";
```

```js
import * as SQLite from "expo-sqlite";
import { GrayClient } from "@gray3/client";
import { GrayKeystore } from "@gray3/keystore";

const storage = await GrayKeystore.create({
  sqlite: { expo: SQLite.openDatabaseSync("gray-wallets.db") },
  password: pin,
});
const client = await GrayClient.create({ storage });
```

Metro: Expo SDK 53+ resolves package `exports` by default. On SDK 51–52 enable
it, or `@gray3/keystore/expo` and the React Native build are not found:

```js
// metro.config.js
const { getDefaultConfig } = require("expo/metro-config");
const config = getDefaultConfig(__dirname);
config.resolver.unstable_enablePackageExports = true; // SDK 51–52 only
module.exports = config;
```

- Polkadot / Bittensor use the asm.js build of `@polkadot/wasm-crypto` (Hermes
  has no WebAssembly); `GrayClient.create` initialises it only when those chains
  are enabled. If you enable them later with `client.chains.add`, call
  `await ensurePolkadotCrypto()` before deriving.
- Monero wallet sync / transfers need monero-ts (WebAssembly + Web Workers) and
  are unavailable; Monero keys and addresses work.
- Keystore passwords run scrypt in JavaScript; measure unlock time on low-end
  devices, or use key mode with a key from `expo-secure-store`.

**Gram (TON) signing on React Native** is opt-in, because @ton/core's React
Native dependencies need native modules. Install
`npm install @ton/core @ton/ton @ton/crypto buffer`, then:

```js
// polyfills.js — after react-native-get-random-values
import { Buffer } from "buffer";
globalThis.Buffer ??= Buffer; // must run before @ton/core is imported
```

```js
// app start
import * as core from "@ton/core";
import * as ton from "@ton/ton";
import { configureTon } from "@gray3/client";

configureTon({ core, ton });
```

```js
// metro.config.js — use @ton/crypto-primitives' browser build (no expo-crypto /
// react-native-fast-pbkdf2 native modules)
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const config = getDefaultConfig(__dirname);
const tonPrimitives = require.resolve("@ton/crypto-primitives/dist/browser.js", {
  paths: [path.dirname(require.resolve("@ton/crypto/package.json"))],
});
config.resolver.resolveRequest = (context, moduleName, platform) =>
  moduleName === "@ton/crypto-primitives"
    ? { type: "sourceFile", filePath: tonPrimitives }
    : context.resolveRequest(context, moduleName, platform);
module.exports = config;
```

### Web (Vite, Next.js client components)

No polyfills are needed for derivation and signing. For Gram signing add a
global `Buffer` before the first Gram signature:

```js
// npm install buffer — app entry
import { Buffer } from "buffer";
globalThis.Buffer ??= Buffer;
```

- Next.js: use the client from client components (`"use client"`) and create it
  in an effect or event handler, not at module scope (server rendering resolves
  the Node build). `transpilePackages` is not needed.
- Polkadot / Bittensor WebAssembly is inlined; there is no `.wasm` file to host.
- Monero wallet sync: bundle monero-ts yourself, serve its `monero.worker.js`,
  and call `configureMonero({ moneroTs: await import("monero-ts"), workerUrl })`
  (default worker URL `/monero.worker.js`). Daemon `headers` need the Node
  header proxy, so point the wallet at a daemon URL that needs none (e.g. your
  own backend route). Never ship `gray.monero.syncConnection()` (it holds your
  secret key) to the browser.
- Kaspa signing is not available.
- For the keystore's `sqlite: { web }` backend, host `sql-wasm.wasm` — see the
  `@gray3/keystore` README.

### Chrome extension (Manifest V3)

Same build as the web. Allow WebAssembly (Polkadot / Bittensor, sql.js):

```json
"content_security_policy": {
  "extension_pages": "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'"
}
```

- Service workers cannot use dynamic `import()`: bundle the worker as one file
  (Vite `build.rollupOptions.output.inlineDynamicImports: true`, esbuild
  without `splitting`).
- Keep keys in the service worker / extension pages, never in content scripts.
  Service workers have no `localStorage` — use `sqlite: { web }` (IndexedDB) or
  `asyncKvAdapter` over `chrome.storage.local`.

### Chains

Without `chains`, new wallets enable every **mainnet** in the catalog. Testnets
are opt-in:

```js
const client = await GrayClient.create({
  storage,
  chains: ["ethereum", "base", "solana", "bitcoin", "ethereum-sepolia"],
});
client.chains.add("polygon"); // affects wallets created afterwards
```

A wallet's `enabledChains` are fixed when it is created.

Custom EVM networks:

```js
await GrayClient.create({
  customChains: [
    {
      id: "my-fork",
      name: "My Fork",
      family: "evm",
      native: { symbol: "F", name: "Fork", decimals: 18 },
      explorer: { url: "https://explorer.example.com" },
      rpcUrl: "https://rpc.example.com", // https only (http for localhost)
      evmChainId: 14601,
    },
  ],
});
```

## Wallet entry points

| Method | Purpose |
|--------|---------|
| `wallets.create({ label?, paths?, bip39Passphrase? })` | New BIP-39 wallet |
| `wallets.importMnemonic({ mnemonic, paths?, bip39Passphrase? })` | Restore from a BIP-39 phrase |
| `wallets.importPrivateKey({ privateKey, family, chainId? })` | Single-key wallet (`family: "evm"` covers every EVM chain) |
| `wallets.importEvmKeystore({ json, password })` | Ethereum JSON V3 keystore |
| `wallets.watch({ family, address })` | Watch-only |
| `wallets.monero.create({ seedType? })` / `wallets.monero.restore({ mnemonic })` | Native Monero |
| `wallets.list()` / `open(id)` / `remove(id)` / `lock()` | Manage |

`bip39Passphrase` (the BIP-39 "25th word") is applied to every family, including
Polkadot / Bittensor (as the SURI `///password`) and Cardano.

Bitcoin Cash addresses are CashAddr (`bitcoincash:q…`). Wallets stored with the
older legacy (`1…`) BCH address are migrated automatically on open.

## Signing prepared transactions

```js
import { Gray } from "@gray3/cloud";

const prepared = await gray.transactions.prepare({
  kind: "transfer",
  chainId: "base",
  from: account.address("base"),
  to,
  value: "1000000000000000", // smallest unit, decimal string
});
const { signedPayload } = await account.signPreparedTransaction(prepared, {
  intent: { kind: "transfer", chainId: "base", from, to, value: "1000000000000000" },
});
await gray.transactions.broadcast({ chainId: "base", signedPayload });
```

Before signing, the client decodes the unsigned payload and rejects it
(`invalid_argument`, "Prepared transaction rejected: …") if it does not match the
prepared summary (`from` / `to` / `value` / `kind`) or, when given, the
caller's `intent`. Pass the intent you built from user input, so that a
tampered prepare response cannot redirect funds.

| Family | What is checked against the decoded payload |
|--------|---------------------------------------------|
| EVM | `evmChainId` (required; EIP-155), sender, recipient, value; ERC-20 `transfer` and ERC-721 `transferFrom` calldata; arbitrary calldata only when the intent includes it |
| Tron | `txID == sha256(raw_data)`, owner, recipient/amount for TRX and TRC-20 |
| Solana | fee payer is the account (single signer), System transfer or SPL Transfer/TransferChecked to the derived ATA; only ComputeBudget/Memo besides it |
| NEAR | signer, receiver, single Transfer amount |
| Aptos | BCS raw transaction: sender, `aptos_account::transfer` / `coin::transfer` arguments |
| Stellar | network passphrase, source, payment destination/amount |
| Cosmos | `accountNumber` (required), TxBody `MsgSend` from/to/amount/denom |
| Polkadot / Bittensor | signer address, call prefix, `transfer` destination and amount |
| Gram (TON) | destination, amount, send mode |
| Filecoin, VeChain, Stacks, XRPL, Cardano | sender / recipient / amount fields of the unsigned payload |
| Sui | BCS `TransactionData`: sender and gas owner, gas budget ≤ prepared budget, only SplitCoins / MergeCoins / TransferObjects; split coins sent to the recipient add up to the amount (native splits the gas coin, tokens must not) |
| Hedera | every node body is a plain CryptoTransfer: payer, debit from the sender and credit to the recipient for exactly the amount; no token transfers, allowance spends or other accounts |
| Algorand | msgpack `pay` / `axfer`: sender, receiver, amount, asset id, fee ≤ prepared fee; close-out, rekey and group fields are rejected |
| Kaspa | inputs are the account's UTXOs, outputs pay only the recipient (exact amount) and change back to the account, fee ≤ prepared fee, no payload |

UTXO chains and Monero are not signed through `signPreparedTransaction`
(`chainSupportsLocalSign(chainId)` reports this). Monero transfers use
`account.monero.prepareTransfer` / `signTransfer(prepared)`.

## Message signing

```js
const { signature, standard, address } = await account.signMessage("hello", "ethereum");
```

| Family | Standard (`standard`) |
|--------|------------------------|
| EVM | `eip191` (personal_sign) |
| Tron | `tip191` |
| Cosmos | `adr036` (base64 signature + pubkey) |
| Bitcoin, Litecoin, Dogecoin, Dash, Bitcoin Cash | `bip137` (P2PKH / P2SH-P2WPKH / P2WPKH; taproot not supported) |
| NEAR | `nep413` (pass `{ recipient }`; nonce returned) |
| Algorand | `"MX"` prefix |
| Sui | personal message intent |
| Solana | raw ed25519 over the message bytes |
| Stellar | `sep53` |
| Kaspa | Kaspa message signing |

All other families throw `unsupported_capability`;
`chainSupportsMessageSign(chainId)` tells you in advance.

## Monero

Requires `"monero"` in `chains` (or no `chains` option).

```js
const xmr = await client.wallets.monero.create({ label: "XMR", password: pin });
await xmr.account(0).monero.sync({ connection: gray.monero.syncConnection() });
const prepared = await xmr.account(0).monero.prepareTransfer({ to: "4…", amount: "0.1" });
const signed = await xmr.account(0).monero.signTransfer(prepared);
```

`gray.monero.syncConnection()` returns your project secret key in its headers:
call it only in the Node.js process that runs the wallet (a server or desktop
backend), never in a browser or mobile app.

Daemon credentials are never handed to the WASM wallet: on Node.js the client
runs a local loopback proxy with per-session digest credentials, an RPC path
allowlist and a `Host` check. Opening a wallet file with an empty password is
rejected.

## Locking

`client.lock()` / `client.wallets.lock()` / `wallet.lock()` zeroize the seed and
imported keys held in memory. Later secret access throws `unauthorized` until the
wallet is opened again.

## Documentation

- [Install](https://docs.gray3.io/sdks/overview/install)
- [Choose your platform](https://docs.gray3.io/sdks/platforms/overview)
- [Create and import wallets](https://docs.gray3.io/sdks/client-wallets/create)
- [Accounts and derivation](https://docs.gray3.io/sdks/client-accounts/accounts)
- [Sign prepared transactions](https://docs.gray3.io/sdks/client-signing/sign-prepared)
- [Sign messages](https://docs.gray3.io/sdks/client-signing/sign-message)
- [Monero](https://docs.gray3.io/sdks/client-monero/types)
- [Troubleshooting](https://docs.gray3.io/sdks/platforms/troubleshooting)

Questions or bugs: <https://console.gray3.io> → Support.

## License

MIT — see [LICENSE](./LICENSE).
