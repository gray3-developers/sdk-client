# Developing @gray3/client

Wallet SDK: keys, signing and Monero sync on device. User docs: <https://docs.gray3.io/sdks/overview/install>. This file is for contributors and is not published to npm.

## Before you start

Node.js 20+, pnpm 11. From the repo root: `pnpm install`.

## Build and test

```bash
pnpm --filter @gray3/client run build
pnpm --filter @gray3/client test
pnpm --filter @gray3/client run typecheck
```

- `pnpm --filter @gray3/bundle-check test` checks the browser and React Native bundles; run it after adding an import.
- Other SDKs import this one through the workspace (`workspace:*`); rebuild it before testing them.
- Public API changes: update `README.md`, the docs site page (`frontends/docs/src/content/sdks/`),
  and [`graphify/sdks.md`](../../graphify/sdks.md). Breaking changes go in the docs changelog.
- No vendor names in errors, README or comments: this code ships publicly.

## Publish

[`deployment/sdks/README.md`](../../deployment/sdks/README.md) (order: core → client → keystore → cloud).
