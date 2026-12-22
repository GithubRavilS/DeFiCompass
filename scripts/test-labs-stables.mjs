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
  isWalletLiveRate,
  isDailyAverageRate,
  computeWalletLiveApy,
  loopingApyPct,
  expiryMsFromLabel,
  sheetRowExpired,
} = require("../lib/labs-stable-strategies.js");
const { meanApyPct, mergeDailyRows } = require("../lib/labs-looping-apy.js");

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

const beforeMat = Date.parse("2026-11-25T23:59:59.000Z");
const afterStrc = Date.parse("2026-11-26T00:00:00.000Z");
const strc = LABS_STABLE_STRATEGIES.find((s) => s.id === "labs-pt-strcx");
assert(isLabsStrategyLive(strc, beforeMat), "STRCx live before expiry");
assert(!isLabsStrategyLive(strc, afterStrc), "STRCx hidden at expiry");
assert(
  isLabsStrategyLive(strc, Date.parse("2026-11-25T23:59:59.999Z")),
  "live while now is strictly before maturityAt",
);
assert(
  !isLabsStrategyLive(strc, Date.parse("2026-11-26T00:00:00.000Z")),
  "hidden at the exact UTC maturityAt",
);
assert(labsStrategyStatus(strc, beforeMat) === "active", "STRCx active before expiry");
assert(labsStrategyStatus(strc, afterStrc) === "matured", "STRCx matured at expiry");
assert(
  labsStrategyStatus({ ...strc, status: "disabled" }, beforeMat) === "disabled",
  "disabled stays disabled",
);
assert(
  labsStrategyStatus({ ...strc, status: "matured" }, beforeMat) === "matured",
  "catalog matured stays matured",
);

const usd3 = LABS_STABLE_STRATEGIES.find((s) => s.id === "labs-pt-usd3");
assert(usd3.maturityAt === "2026-12-17T00:00:00.000Z", "USD3 uses 17DEC contract expiry");
assert(Date.parse(usd3.maturityAt) / 1000 === 1797465600, "USD3 expiry() unix");
const primaryUrls = {
  "labs-pt-usd3":
    "https://app.pendle.finance/trade/markets/0x4a5067c3ff1abb7449244025b0e37feaf77d8e3e/swap?chain=ethereum&view=pt&chart=price",
  "labs-pt-strcx":
    "https://app.pendle.finance/trade/markets/0x8ce3a13852d13e0e991c677a8c6137584e2b7635/swap?chain=ethereum&view=pt&chart=price",
  "labs-fxb-20261231":
    "https://swap.cow.fi/#/1/limit/0x853d955acef822db058eb8505911ed77f175b99e/0x76237bcfdbe8e06fb774663add96216961df4ff3",
  "labs-pendle-lp-apxusd-20270210":
    "https://app.pendle.finance/trade/pools/0x99f8c4d0038cda3adcbcd78eb37fcb5916d23e7a/zap/in?chain=ethereum",
  "labs-looping-pt-usd3-usdt": "https://app.pendle.finance/trade/looping?chain=ethereum",
};
assert(usd3.primaryUrl === primaryUrls["labs-pt-usd3"], "USD3 primary open URL");
assert(usd3.primaryUrl.includes("view=pt"), "USD3 opens PT view");

const fxb = LABS_STABLE_STRATEGIES.find((s) => s.id === "labs-fxb-20261231");
const lp = LABS_STABLE_STRATEGIES.find((s) => s.id === "labs-pendle-lp-apxusd-20270210");
const looping = LABS_STABLE_STRATEGIES.find((s) => s.id === "labs-looping-pt-usd3-usdt");
[usd3, strc, fxb, lp, looping].forEach((s) => {
  const mat = Date.parse(s.maturityAt);
  assert(isLabsStrategyLive(s, mat - 1), `${s.id} live 1ms before maturity`);
  assert(!isLabsStrategyLive(s, mat), `${s.id} hidden at maturity without redeploy`);
});
assert(fxb.maturityAt === "2027-01-01T00:00:00.000Z", "FXB uses contract MATURITY_TIMESTAMP");
assert(
  fxb.settlementAsset === "0x853d955acef822db058eb8505911ed77f175b99e",
  "FXB FRAX() settlement is Legacy FRAX",
);
assert(
  strc.descRu.startsWith("PT на базе токенизированного STRC."),
  "STRCx card uses the short review blurb",
);
assert(Date.parse(fxb.maturityAt) / 1000 === 1798761600, "FXB MATURITY_TIMESTAMP unix");
assert(
  strc.maturityAt === "2026-11-26T00:00:00.000Z",
  "STRCx uses contract PT expiry, not the 25 Nov UI label",
);
assert(Date.parse(strc.maturityAt) / 1000 === 1795651200, "STRCx expiry() unix");
assert(
  Date.parse(usd3.maturityAt) === Date.UTC(2026, 11, 17),
  "USD3 maturityAt is 17 Dec 2026 00:00 UTC",
);
assert(
  Date.parse(strc.maturityAt) === Date.UTC(2026, 10, 26),
  "STRCx maturityAt is 26 Nov 2026 00:00 UTC",
);
assert(
  Date.parse(fxb.maturityAt) === Date.UTC(2027, 0, 1),
  "FXB maturityAt is 1 Jan 2027 00:00 UTC",
);
LABS_STABLE_STRATEGIES.forEach((s) => {
  assert(s.maturityAt.endsWith("Z"), `${s.id} maturityAt is UTC`);
  assert(!s.maturityAt.includes("+"), `${s.id} maturityAt has no local offset`);
});
assert(
  fxb.primaryUrl.includes("0x853d955acef822db058eb8505911ed77f175b99e"),
  "Cowswap sells Legacy FRAX",
);
assert(
  fxb.primaryUrl.toLowerCase().includes("0x76237bcfdbe8e06fb774663add96216961df4ff3"),
  "Cowswap buys FXB",
);

const merged = applyLabsStableCatalog(
  [curve, { id: 1, categoryId: "stables", name: "Keep", apy: "5" }],
  beforeMat,
);
assert(!merged.some((t) => isDisabledCurveMonadPool(t)), "curve monad excluded from catalog apply");
assert(merged.filter((t) => t.strategyId).length === 5, "five live labs rows before STRCx expiry");
assert(
  merged.some((t) => t.name === "Keep"),
  "unrelated stables remain",
);

const after = applyLabsStableCatalog([curve], afterStrc);
assert(
  after
    .filter((t) => t.strategyId)
    .map((t) => t.strategyId)
    .join(",") ===
    "labs-pt-usd3,labs-fxb-20261231,labs-pendle-lp-apxusd-20270210,labs-looping-pt-usd3-usdt",
  "STRCx dropped after maturity, others remain",
);

const rates = Object.fromEntries(
  merged.filter((t) => t.strategyId).map((t) => [t.strategyId, t.apy]),
);
assert(rates["labs-pt-usd3"] === "14.0", "saved 14.0");
assert(rates["labs-pt-strcx"] === "22.1", "saved 22.1");
assert(rates["labs-fxb-20261231"] === "16.0", "saved 16.0");
merged
  .filter((t) => t.strategyId && isSavedReviewRate(t))
  .forEach((t) => {
    assert(t.apy === t.savedAprPct, `${t.strategyId} APY is the stored annual rate`);
  });
assert(
  merged
    .filter((t) => t.strategyId && isSavedReviewRate(t))
    .sort((a, b) => parseFloat(b.apy) - parseFloat(a.apy))
    .map((t) => t.apy)
    .join(",") === "22.1,16.0,14.0",
  "sort uses saved annual rates",
);

const requiredKeys = [
  "id",
  "protocol",
  "chain",
  "marketAddress",
  "tokenAddress",
  "savedAprPct",
  "rateKind",
  "publishedAt",
  "sourceUrl",
  "primaryUrl",
  "extraLinks",
  "maturityAt",
  "status",
];
const allowedStatus = new Set(["active", "matured", "disabled"]);
LABS_STABLE_STRATEGIES.forEach((s) => {
  requiredKeys.forEach((k) => {
    assert(Object.prototype.hasOwnProperty.call(s, k), `${s.id} missing ${k}`);
  });
  if (s.id === "labs-pendle-lp-apxusd-20270210") {
    assert(s.rateKind === "wallet-live", `${s.id} rateKind`);
  } else if (s.id === "labs-looping-pt-usd3-usdt") {
    assert(s.rateKind === "daily-average", `${s.id} rateKind`);
    assert(s.leverage === 7.5, `${s.id} leverage`);
    assert(s.launchDate === "2026-11-10", `${s.id} launch`);
  } else {
    assert(s.rateKind === "review-saved", `${s.id} rateKind`);
    assert(
      s.rateKindLabel === "сохранённая ставка исходного разбора",
      `${s.id} rate type is the original review rate`,
    );
  }
  assert(allowedStatus.has(s.status), `${s.id} status`);
  assert(typeof s.publishedAt === "string", `${s.id} publishedAt stored, not invented`);
  assert(s.liveEntryAprPct == null, `${s.id} live entry stays a separate empty field`);
  assert(Array.isArray(s.extraLinks), `${s.id} extraLinks`);
  assert(/\.\d{3}Z$/.test(s.maturityAt) || /T.*Z$/.test(s.maturityAt), `${s.id} maturityAt UTC`);
});

assert(strc.publishedAt === "2026-10-05", "STRCx stores the 5 Oct workshop date");
const publicationUrls = {
  "labs-pt-usd3": "https://t.me/c/2520601362/233/740",
  "labs-pt-strcx": "https://t.me/c/2520601362/292/802",
  "labs-fxb-20261231": "https://t.me/c/2520601362/304/806",
};
LABS_STABLE_STRATEGIES.forEach((s) => {
  if (s.id === "labs-pendle-lp-apxusd-20270210" || s.id === "labs-looping-pt-usd3-usdt") {
    assert(s.sourceUrl === "", `${s.id} has no review publication URL`);
    return;
  }
  assert(s.sourceUrl === publicationUrls[s.id], `${s.id} publication URL`);
  assert(!s.sourceUrl.endsWith("."), `${s.id} publication URL has no trailing period`);
});
assert(
  merged.find((t) => t.strategyId === "labs-pt-usd3").sourceUrl === publicationUrls["labs-pt-usd3"],
  "live USD3 row stores the publication URL",
);
assert(
  merged.find((t) => t.strategyId === "labs-pt-strcx").sourceUrl ===
    publicationUrls["labs-pt-strcx"],
  "live STRCx row stores the publication URL",
);
assert(
  merged.find((t) => t.strategyId === "labs-fxb-20261231").sourceUrl ===
    publicationUrls["labs-fxb-20261231"],
  "live FXB row stores the publication URL, not the 808 entry guide",
);
assert(usd3.publishedAt === "", "USD3 has no publication date in the source");
assert(fxb.publishedAt === "", "FXB has no publication date in the source");
assert(
  merged.find((t) => t.strategyId === "labs-pt-strcx").publishedAt === "2026-10-05",
  "live STRCx row carries publishedAt",
);
assert(
  merged.find((t) => t.strategyId === "labs-pt-usd3").publishedAt === "",
  "live USD3 row does not invent publishedAt",
);

const stored = merged.find((t) => t.strategyId === "labs-pt-usd3");
assert(usd3.id === "labs-pt-usd3", "catalog id is stable");
assert(stored.id === "labs-pt-usd3", "live row id is the catalog id");
assert(stored.strategyId === "labs-pt-usd3", "stable id on live row");
const shifted = applyLabsStableCatalog(
  [
    { id: 1, categoryId: "stables", name: "A", apy: "1" },
    { id: 40, categoryId: "stables", name: "B", apy: "2" },
  ],
  beforeMat,
);
assert(
  shifted.find((t) => t.strategyId === "labs-pt-usd3").id === "labs-pt-usd3",
  "sheet refresh must not mint a new numeric id",
);
const identity = {
  "labs-pt-usd3": {
    protocol: "Pendle",
    chain: "Ethereum",
    marketAddress: "0x4a5067c3ff1abb7449244025b0e37feaf77d8e3e",
    tokenAddress: "0x7f47c3e6b2c00fc4eb4d5ae50d0ab0ab6888eb4d",
  },
  "labs-pt-strcx": {
    protocol: "Pendle",
    chain: "Ethereum",
    marketAddress: "0x8ce3a13852d13e0e991c677a8c6137584e2b7635",
    tokenAddress: "0x599ef448e1d3378ed2dd7982d4b00615d9e5bf77",
  },
  "labs-fxb-20261231": {
    protocol: "Frax Finance",
    chain: "Ethereum",
    marketAddress: "0x76237bcfdbe8e06fb774663add96216961df4ff3",
    tokenAddress: "0x76237bcfdbe8e06fb774663add96216961df4ff3",
  },
  "labs-pendle-lp-apxusd-20270210": {
    protocol: "Pendle",
    chain: "Ethereum",
    marketAddress: "0x99f8c4d0038cda3adcbcd78eb37fcb5916d23e7a",
    tokenAddress: "0x99f8c4d0038cda3adcbcd78eb37fcb5916d23e7a",
  },
  "labs-looping-pt-usd3-usdt": {
    protocol: "Pendle",
    chain: "Ethereum",
    marketAddress: "0x4a5067c3ff1abb7449244025b0e37feaf77d8e3e",
    tokenAddress: "0x7f47c3e6b2c00fc4eb4d5ae50d0ab0ab6888eb4d",
  },
};
Object.keys(identity).forEach((id) => {
  const row = merged.find((t) => t.strategyId === id);
  const exp = identity[id];
  assert(row.protocol === exp.protocol, `${id} protocol`);
  assert(row.chain === exp.chain, `${id} chain`);
  assert(row.chainId === 1, `${id} chainId`);
  assert(row.marketAddress === exp.marketAddress, `${id} market address`);
  assert(row.tokenAddress === exp.tokenAddress, `${id} token address`);
});
assert(
  merged.find((t) => t.strategyId === "labs-fxb-20261231").settlementAsset ===
    "0x853d955acef822db058eb8505911ed77f175b99e",
  "FXB stores Legacy FRAX separately from the FXB token",
);
assert(stored.savedAprPct === "14.0", "saved annual rate on live row");
assert(stored.rateKind === "review-saved", "rate kind is original review");
assert(
  stored.rateKindLabel === "сохранённая ставка исходного разбора",
  "live row stores the original-review rate type",
);
assert(stored.sourceUrl === usd3.sourceUrl, "publication URL on live row");
assert(stored.primaryUrl === usd3.primaryUrl, "primary open URL on live row");
LABS_STABLE_STRATEGIES.forEach((s) => {
  const row = merged.find((t) => t.strategyId === s.id);
  assert(s.primaryUrl === primaryUrls[s.id], `${s.id} catalog primary URL`);
  assert(row.primaryUrl === s.primaryUrl, `${s.id} live primaryUrl`);
  assert(row.link === s.primaryUrl, `${s.id} card CTA uses primary URL`);
  assert(s.primaryUrl !== s.sourceUrl, `${s.id} open URL is not the publication`);
  assert(!s.primaryUrl.endsWith("."), `${s.id} primary URL has no trailing period`);
  assert(
    !s.extraLinks.some((item) => item.url === s.primaryUrl),
    `${s.id} extra links stay off the main open URL`,
  );
});
assert(strc.primaryUrl.includes("view=pt"), "STRCx opens PT view");
const extraUrls = {
  "labs-pt-usd3": [
    "https://app.morpho.org/ethereum/variable/0xf8c5aa31ea6b2a068a9eddb46dd110cae57bf0f12be9583a3f9a818effecba89/pt-usd3-17dec2026-usdc#market",
    "https://fluid.io/1/lite/usdc?mode=deposit",
  ],
  "labs-pt-strcx": [],
  "labs-fxb-20261231": [
    "https://www.geckoterminal.com/eth/pools/0xe035e27a8ed6842b478933820f90093d205f7098",
    "https://app.frax.finance/fxb/bonds",
    "https://t.me/c/2520601362/304/806",
    "https://t.me/c/2520601362/304/808",
  ],
  "labs-pendle-lp-apxusd-20270210": [
    "https://app.pendle.finance/trade/markets/0x99f8c4d0038cda3adcbcd78eb37fcb5916d23e7a/swap?chain=ethereum&view=pt",
  ],
  "labs-looping-pt-usd3-usdt": [
    "https://app.morpho.org/ethereum/variable/0x37a584c981f6f59f7532ae5565732ee54647773d425978eb94d4cd29c21ff53b",
    "https://app.pendle.finance/trade/markets/0x4a5067c3ff1abb7449244025b0e37feaf77d8e3e/swap?chain=ethereum&view=pt",
  ],
};
LABS_STABLE_STRATEGIES.forEach((s) => {
  const urls = s.extraLinks.map((item) => item.url);
  const row = merged.find((t) => t.strategyId === s.id);
  assert(urls.join("\n") === extraUrls[s.id].join("\n"), `${s.id} extra links`);
  assert(
    row.extraLinks.map((item) => item.url).join("\n") === extraUrls[s.id].join("\n"),
    `${s.id} live extra links`,
  );
  urls.forEach((url) => {
    assert(!url.endsWith("."), `${s.id} extra URL has no trailing period: ${url}`);
    assert(url !== s.primaryUrl, `${s.id} extra URL is not the main CTA`);
  });
});
assert(fxb.primaryUrl.includes("/1/limit/"), "FXB opens Cowswap limit");
assert(
  Array.isArray(stored.extraLinks) && stored.extraLinks.length === 2,
  "USD3 extra links are Morpho and Fluid",
);
assert(stored.maturityAt === "2026-12-17T00:00:00.000Z", "maturityAt UTC on live row");
assert(
  merged.find((t) => t.strategyId === "labs-pt-strcx").maturityAt === "2026-11-26T00:00:00.000Z",
  "live STRCx maturityAt UTC",
);
assert(
  merged.find((t) => t.strategyId === "labs-fxb-20261231").maturityAt ===
    "2027-01-01T00:00:00.000Z",
  "live FXB maturityAt UTC",
);
assert(stored.status === "active", "lifecycle status on live row");
assert(stored.strategyStatus === "active", "strategyStatus on live row");
merged
  .filter((t) => t.strategyId)
  .forEach((t) => {
    assert(t.status === "active" && t.strategyStatus === "active", `${t.strategyId} live status`);
  });
const maturedNow = applyLabsStableCatalog([], afterStrc);
assert(
  !maturedNow.some((t) => t.strategyId === "labs-pt-strcx"),
  "matured STRCx is not injected into the live list",
);

const sheetOverwrite = applyLabsStableCatalog(
  [
    {
      categoryId: "stables",
      name: "Pendle PT-USD3 live",
      apy: "99.9",
      chain: "Ethereum",
      link: "https://app.pendle.finance/trade/markets/0x4a5067c3ff1abb7449244025b0e37feaf77d8e3e/swap?chain=ethereum",
    },
  ],
  beforeMat,
);
const usd3Row = sheetOverwrite.find((t) => t.strategyId === "labs-pt-usd3");
assert(
  usd3Row.apy === "14.0" && usd3Row.savedAprPct === "14.0",
  "sheet APY must not overwrite saved 14.0",
);
assert(
  !sheetOverwrite.some((t) => String(t.apy) === "99.9"),
  "live sheet duplicate of known market dropped from card APY",
);
assert(
  usd3Row.liveEntryAprPct == null,
  "sheet APY is not treated as a live entry rate until that field is set on purpose",
);
merged
  .filter((t) => t.strategyId && t.rateKind === "review-saved")
  .forEach((t) => {
    assert(isSavedReviewRate(t), `${t.strategyId} is a saved review rate`);
  });
assert(
  isWalletLiveRate(merged.find((t) => t.strategyId === "labs-pendle-lp-apxusd-20270210")),
  "apxUSD LP is a live wallet rate",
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
  !afterReusde.some((t) => String(t.pair || "").includes("reUSDe")),
  "PT-reUSDe stays off the list after 10 Dec 2026",
);
const closedLp = applyLabsStableCatalog(
  [
    {
      strategyId: "labs-pendle-lp-apxusd-20270210",
      rateKind: "wallet-live",
      status: "matured",
      strategyStatus: "matured",
      apy: "",
    },
  ],
  Date.parse("2026-12-22T00:00:00.000Z"),
);
assert(
  !closedLp.some((t) => t.strategyId === "labs-pendle-lp-apxusd-20270210"),
  "closed Pendle LP is not put back with the old 214%",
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
assert(isDailyAverageRate(looping), "looping uses daily average");
assert(!isSavedReviewRate(looping), "looping is not a frozen review rate");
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
assert(looping.maturityAt === "2026-12-17T00:00:00.000Z", "looping hides at USD3 expiry");
assert(lp.costBasisUsd === 3512.69, "LP cost is the two zap-ins");
assert(lp.wallet.toLowerCase() === "0x1fb07ac5643428710ee3bf5a73a4a66d0762f355", "LP wallet");
assert(lp.maturityAt === "2027-02-11T00:00:00.000Z", "LP hides at Pendle expiry");
assert(!isSavedReviewRate(lp), "LP is not a frozen review rate");

console.log("test-labs-stables: ok");
