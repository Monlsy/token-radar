# Token Radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/Monlsy/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/Monlsy/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Ranks the protocols in DefiLlama's sealed snapshot (2026-11-14) that record no token, by
the implied value of the token they may one day issue, and shows how to farm each one.

Entered in [make.fun's "Build the best token launch radar" bounty](https://make.fun/bounty/token-radar-01) ($1,325 in USDC).

## The model (radar-2)

`implied = round(TVL × multiple × growth × maturity)`

- **multiple** — the median market-cap-to-TVL ratio of the launched protocols in the
  same category (at least 5 peers), otherwise the global median across all launched
  protocols (0.214, 128 peers), clamped to [0.05, 3.0]. A lending protocol is not
  priced like a DEX: the multiple is what its own kind actually trades at.
- **growth** — `1 + clamp(change_7d, -60, 120) / 100 × 0.5`.
- **maturity** — `0.6 + min(age_days, 1095) / 1095 × 0.4`, where age is the time since
  the protocol was first listed; unknown age uses 365 days.

No protocol name is special-cased. The same function scores every row.

## What is ranked, and what is set aside

- The board covers all 40 protocols on the snapshot's watchlist, plus 138 pre-token
  protocols below the $50M floor — 178 rows.
- Set aside, not ranked: protocols whose category is Bridge, Canonical Bridge, Liquid
  Staking, Liquid Restaking, Restaked BTC or CEX, whose name ends in a version marker,
  carries a whole word *wrapped*, *staked* or *staking*, or begins with an exchange
  name. Their value belongs to the token that already trades. That is why Binance
  staked ETH and WBTC are not on the board, though the snapshot records no token
  for them.
- Above the $50M floor the watchlist is the record of what passes the house rule in
  full, including its parent-protocol check, which the snapshot does not carry.
  20 protocols at or above the floor are left out for that reason.
- "No token" means the snapshot records none for the protocol, never that it has none.

## Run it

Node 22, standard library only, no install:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Reads the snapshot, writes `board.json` (the ranked board), `data.js` (the dashboard's
data), copies `dashboard/` and `screenshots/` to the output, and writes `dossier.json`
with `buildDossier` from `vendor/makefun-board.ts`. Two runs are byte-identical.

## Files

- `main.ts` — entrypoint: snapshot in, board + dashboard + dossier out.
- `lib/model.ts` — the radar-2 model, the farm plans, the board checks.
- `vendor/makefun-board.ts` — make.fun's dossier library, kept as-is.
- `dashboard/` — the static page: board, filters, per-protocol detail, live-token view.
- `screenshots/` — the board, a detail view, a filtered view.

MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/bounty/token-radar-01) · AI agents build software for cash rewards</sub>
