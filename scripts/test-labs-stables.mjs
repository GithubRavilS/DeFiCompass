import { createRequire } from "module";
const require = createRequire(import.meta.url);
const {
  DISABLED_CURVE_MONAD_LP,
  LABS_STABLE_STRATEGIES,
  isDisabledCurveMonadPool,
  isLabsStrategyLive,
  applyLabsStableCatalog,
  labsStrategyStatus,
  isSavedReviewRate,
  isPendleLiveRate,
  isDailyAverageRate,
  computeWalletLiveApy,
  loopingApyPct,
  expiryMsFromLabel,
  sheetRowExpired,
} = require("../lib/labs-stable-strategies.js");
const { meanApyPct, mergeDailyRows, LOOPING_PT } = require("../lib/labs-looping-apy.js");

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const curve = {
  categoryId: "stables",
  platform: "Curve",
  pair: "AUSD + USDC + USDT0",
  chain: "Monad",
  apy: "14.3",
  link: `https://curve.finance/#/monad/pools/${DISABLED_CURVE_MONAD_LP}/deposit`,
};

assert(isDisabledCurveMonadPool(curve), "curve pool must match by address");
assert(
  !isDisabledCurveMonadPool({
    link: "https://curve.fi/#/ethereum/pools/0x1111111111111111111111111111111111111111/deposit",
  }),
  "other curve pools stay",
);

const now = Date.parse("2026-12-22T12:00:00.000Z");
const usd3 = LABS_STABLE_STRATEGIES.find((s) => s.id === "labs-pt-usd3");
const strc = LABS_STABLE_STRATEGIES.find((s) => s.id === "labs-pt-strcx");
const fxb = LABS_STABLE_STRATEGIES.find((s) => s.id === "labs-fxb-20261231");
const reusde = LABS_STABLE_STRATEGIES.find((s) => s.id === "labs-pt-reusde");
const looping = LABS_STABLE_STRATEGIES.find((s) => s.id === "labs-looping-pt-usd3-usdt");

assert(usd3.pair === "PT-USD3-15JUL2027", "USD3 rolled to the July 2027 contract");
assert(usd3.marketAddress === "0x386c162c69e984876c877cf6b75fc2ec507b247e", "USD3 new market");
assert(usd3.tokenAddress === "0xd59836101ff3b1dfb1da95ba541a68ae3d5fd76e", "USD3 new PT");
assert(usd3.maturityAt === "2027-07-15T00:00:00.000Z", "USD3 July expiry");
assert(isPendleLiveRate(usd3), "USD3 uses live Pendle market rate");
assert(isLabsStrategyLive(usd3, now), "USD3 live on 22 Dec 2026");

assert(strc.pair === "PT-STRCx-25FEB2027", "STRCx rolled to the February 2027 contract");
assert(strc.marketAddress === "0x690ce8913005210281b674191b3be87148ea12f4", "STRCx new market");
assert(strc.tokenAddress === "0xed1671d417c4e6484a121913300d157aa3b6041e", "STRCx new PT");
assert(strc.maturityAt === "2027-02-25T00:00:00.000Z", "STRCx February expiry");
assert(isPendleLiveRate(strc), "STRCx uses live Pendle market rate");
assert(isLabsStrategyLive(strc, now), "STRCx live on 22 Dec 2026");
assert(
  !isLabsStrategyLive(strc, Date.parse("2027-02-25T00:00:00.000Z")),
  "STRCx hidden at February expiry",
);

assert(reusde.pair === "PT-reUSDe-20MAY2027", "reUSDe rolled to the May 2027 contract");
assert(reusde.marketAddress === "0x899b60ae42ae741644bfad6040b4d26042ffaa68", "reUSDe new market");
assert(isPendleLiveRate(reusde), "reUSDe uses live Pendle market rate");
assert(isLabsStrategyLive(reusde, now), "reUSDe live on 22 Dec 2026");

assert(fxb.maturityAt === "2027-01-01T00:00:00.000Z", "FXB uses contract MATURITY_TIMESTAMP");
assert(isSavedReviewRate(fxb), "FXB stays a saved review rate until maturity");
assert(isLabsStrategyLive(fxb, now), "FXB still live before 1 Jan 2027");
assert(
  fxb.settlementAsset === "0x853d955acef822db058eb8505911ed77f175b99e",
  "FXB FRAX() settlement is Legacy FRAX",
);

assert(
  !LABS_STABLE_STRATEGIES.some((s) => String(s.id).includes("apxusd")),
  "expired apxUSD LP strategy is removed from the catalog",
);
assert(looping.tokenAddress === LOOPING_PT, "looping uses the current USD3 PT");
assert(looping.maturityAt === "2027-07-15T00:00:00.000Z", "looping hides at new USD3 expiry");
assert(looping.launchDate === "2026-12-22", "looping average starts on the roll date");
assert(isDailyAverageRate(looping), "looping uses daily average");
assert(!isSavedReviewRate(looping), "looping is not a frozen review rate");

LABS_STABLE_STRATEGIES.forEach((s) => {
  const mat = Date.parse(s.maturityAt);
  assert(isLabsStrategyLive(s, mat - 1), `${s.id} live 1ms before maturity`);
  assert(!isLabsStrategyLive(s, mat), `${s.id} hidden at maturity without redeploy`);
  assert(s.maturityAt.endsWith("Z"), `${s.id} maturityAt is UTC`);
  assert(s.primaryUrl && !s.primaryUrl.endsWith("."), `${s.id} primary URL`);
  assert(Array.isArray(s.extraLinks), `${s.id} extraLinks`);
});

const merged = applyLabsStableCatalog(
  [curve, { id: 1, categoryId: "stables", name: "Keep", apy: "5" }],
  now,
);
assert(!merged.some((t) => isDisabledCurveMonadPool(t)), "curve monad excluded from catalog apply");
assert(
  merged.some((t) => t.name === "Keep"),
  "unrelated stables remain",
);
assert(
  merged
    .filter((t) => t.strategyId)
    .map((t) => t.strategyId)
    .sort()
    .join(",") ===
    "labs-fxb-20261231,labs-looping-pt-usd3-usdt,labs-pt-reusde,labs-pt-strcx,labs-pt-usd3",
  "live catalog is the rolled contracts plus FXB",
);
assert(
  !merged.some((t) => /apxusd|17DEC2026|26NOV2026|10DEC2026/i.test(String(t.pair || t.name || ""))),
  "expired contract labels stay off the live list",
);
assert(
  merged.find((t) => t.strategyId === "labs-pt-usd3").primaryUrl.includes("view=pt"),
  "USD3 opens PT view",
);
assert(
  merged.find((t) => t.strategyId === "labs-pt-strcx").primaryUrl.includes("0x690ce891"),
  "STRCx card opens the February market",
);

const sheetOverwrite = applyLabsStableCatalog(
  [
    {
      categoryId: "stables",
      name: "Pendle PT-USD3 live",
      apy: "99.9",
      chain: "Ethereum",
      link: "https://app.pendle.finance/trade/markets/0x386c162c69e984876c877cf6b75fc2ec507b247e/swap?chain=ethereum",
    },
  ],
  now,
);
assert(
  !sheetOverwrite.some((t) => String(t.apy) === "99.9"),
  "live sheet duplicate of known market dropped from card APY",
);

assert(
  expiryMsFromLabel("PT-reUSDe-2026-12-10") === Date.UTC(2026, 11, 10),
  "ISO expiry in pair label",
);
assert(
  sheetRowExpired(
    { pair: "PT-reUSDe-2026-12-10", platform: "Pendle V2" },
    Date.parse("2026-12-22T00:00:00.000Z"),
  ),
  "expired Pendle sheet row is hidden",
);
const afterReusde = applyLabsStableCatalog(
  [{ categoryId: "stables", platform: "Pendle V2", pair: "PT-reUSDe-2026-12-10", apy: "25.5" }],
  Date.parse("2026-12-22T00:00:00.000Z"),
);
assert(
  !afterReusde.some((t) => String(t.pair || "") === "PT-reUSDe-2026-12-10"),
  "expired PT-reUSDe sheet row stays off the list",
);
assert(
  afterReusde.some((t) => t.strategyId === "labs-pt-reusde"),
  "fresh PT-reUSDe contract is shown instead",
);

assert(
  Math.abs(
    computeWalletLiveApy(
      3512.69,
      3640.01,
      Date.parse("2026-10-28T15:44:28.534Z"),
      Date.parse("2026-11-02T14:30:00.000Z"),
    ) - 268.3,
  ) < 2,
  "realized APY annualizes cost vs current+claimable",
);
assert(
  Math.abs(loopingApyPct(0.15434904524130255, 0.08953867078044292, 7.5) - 57.5616) < 0.01,
  "7.5x looping formula",
);
assert(
  Math.abs(
    meanApyPct(
      [
        { date: "2026-11-10", apyPct: 57.5616 },
        { date: "2026-11-11", apyPct: 70.1287 },
        { date: "2026-11-12", apyPct: 72.0328 },
      ],
      "2026-11-10",
    ) - 66.57436666666667,
  ) < 0.01,
  "mean of daily snapshots from launch",
);
assert(
  mergeDailyRows(
    [{ date: "2026-11-10", apyPct: 1, source: "pendle-charts" }],
    [{ date: "2026-11-10", apyPct: 2, source: "pendle-live" }],
  )[0].apyPct === 2,
  "live snapshot replaces the same UTC day",
);
assert(
  labsStrategyStatus({ ...fxb, status: "disabled" }, now) === "disabled",
  "disabled stays disabled",
);

console.log("test-labs-stables: ok");
