import { createRequire } from "module";
const require = createRequire(import.meta.url);
const {
  feeApyPct,
  computeNavApyPct,
  parseKrystalLink,
  parseRevertLink,
  revertFeeApyFromData,
  krystalFeeApyFromPos,
} = require("../lib/lp-fee-apy.js");

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

assert(
  Math.abs(feeApyPct(0.01015, 0.49981, 156.36) - 4.745) < 0.05,
  "krystal fee APY from commissions",
);
assert(
  Math.abs(feeApyPct(0.023923, 0.464577, 195.965) - 9.59) < 0.05,
  "revert fee APY from fees/deposits",
);
assert(
  feeApyPct(0.18, 0.5, 156) > 80,
  "PnL must not be used: 0.18/0.5 would be ~84% if mistaken for fees",
);
assert(feeApyPct(0, 0.5, 156) === 0, "zero fees → 0%");
assert(feeApyPct(1, 0, 10) == null, "no invest → skip");

const k = parseKrystalLink(
  "https://cloud-ui.krystal.app/positions/8453/0x827922686190790b37229fd06084350e74485b72-71876224",
);
assert(k && k.nft === "71876224" && k.chainId === 8453, "krystal nft parse");
assert(
  parseKrystalLink(
    "https://defi.krystal.app/positions/8453/0x827922686190790b37229fd06084350e74485b72-71876224",
  ).nft === "71876224",
  "defi.krystal.app parse",
);

const r = parseRevertLink("https://revert.finance/#/uniswap-position/optimism/1089241");
assert(r && r.nft === "1089241" && r.exchange === "uniswapv3", "revert parse");

const computed = revertFeeApyFromData({
  fees_value: "0.023923457686434176",
  deposits_value: "0.4645768101327963",
  age: "195.9645602",
  performance: { hodl: { apr: "7.07", roi: "3.8", fee_apr: "10", pnl: "0.017" } },
});
assert(
  computed && Math.abs(computed.apy - 9.59) < 0.1,
  "must use fees/deposits, not hodl.apr/roi/pnl",
);

assert(
  Math.abs(computeNavApyPct(0.12, 1, 365 * 24) - 12) < 0.05,
  "nav APY = earned/principal/year",
);

const now = Date.now();
const minted = Math.floor(now / 1000) - 365 * 86400;
const claimedAt = Math.floor(now / 1000) - 10 * 86400;
const withCake = krystalFeeApyFromPos(
  {
    feePending: [{ quotes: { usd: { value: 0.02 } } }],
    feesClaimed: [],
    farmRewardsClaimed: [{ quotes: { usd: { value: 0.1 } } }],
    farmRewardsPending: [],
    totalDepositValue: 1,
    createdTime: minted,
    openedTime: claimedAt,
  },
  now,
);
assert(
  withCake && Math.abs(withCake.apy - 12) < 0.3,
  "CAKE claimed + fees, age from mint not last claim",
);
const feesOnly = krystalFeeApyFromPos(
  {
    feePending: [{ quotes: { usd: { value: 0.02 } } }],
    feesClaimed: [],
    totalDepositValue: 1,
    createdTime: minted,
    openedTime: minted,
  },
  now,
);
assert(withCake.apy > feesOnly.apy * 3, "farm must raise APY vs fees-only");

const withFarmRevert = revertFeeApyFromData(
  {
    fees_value: "0.02",
    rewards_value: "0.1",
    deposits_value: "1",
    age: "365",
    first_mint_ts: minted,
  },
  now,
);
assert(withFarmRevert && withFarmRevert.apy > 10, "Revert APY includes farm rewards_value");

const brokenUsdc = revertFeeApyFromData(
  {
    token0: "0xusdc",
    token1: "0xweth",
    tokens: {
      "0xusdc": { symbol: "USDC", price: "0E-30", decimals: 6 },
      "0xweth": { symbol: "WETH", price: 1500, decimals: 18 },
    },
    collected_fees0: 0.02,
    collected_fees1: 0,
    uncollected_fees0: 0.01,
    uncollected_fees1: 0,
    fees_value: 0.01,
    deposits_value: 0.07,
    performance: { usd: { deposits_value: 0.5, fee_apr: 7.2 } },
    age: 235,
    first_mint_ts: Math.floor(Date.now() / 1000) - 235 * 86400,
  },
  Date.now(),
);
assert(brokenUsdc && brokenUsdc.invested === 0.5, "USD deposits win over broken token valuation");
assert(
  brokenUsdc && brokenUsdc.fees >= 0.03 - 1e-9,
  "USDC fees count even when Revert reports USDC price 0",
);
assert(
  brokenUsdc && brokenUsdc.apy < 20,
  "zero USDC price must not inflate fee APY into the 40% range",
);

console.log("test-lp-fee-apy: ok");
