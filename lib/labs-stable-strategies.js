/**
 * Labs Strategies in «Стейблкоин-стратегии»: saved review APRs + contract maturity.
 * Live list hides a row when Date.now() >= maturityAt (no redeploy).
 */

const {
  loopingApyPct,
  fetchUsd3UsdtLoopingSnapshot,
  meanApyPct,
  mergeDailyRows,
  utcDateKey,
  DEFAULT_LEVERAGE,
} = require("./labs-looping-apy");
function dailyApyStore() {
  return require("./labs-daily-apy-store");
}

const DISABLED_CURVE_MONAD_LP = "0x942644106b073e30d72c2c5d7529d5c296ea91ab";

const LABS_STABLE_STRATEGIES = [
  {
    id: "labs-pt-usd3",
    status: "active",
    protocol: "Pendle",
    title: "Pendle · PT-USD3",
    pair: "PT-USD3-15JUL2027",
    chain: "Ethereum",
    chainId: 1,
    marketAddress: "0x386c162c69e984876c877cf6b75fc2ec507b247e",
    tokenAddress: "0xd59836101ff3b1dfb1da95ba541a68ae3d5fd76e",
    savedAprPct: "8.4",
    liveEntryAprPct: null,
    rateKind: "pendle-live",
    rateKindLabel: "текущая рыночная ставка PT",
    rateScope: "pt-only",
    publishedAt: "",
    sourceUrl: "https://t.me/c/2520601362/233/740",
    primaryUrl:
      "https://app.pendle.finance/trade/markets/0x386c162c69e984876c877cf6b75fc2ec507b247e/swap?chain=ethereum&view=pt&chart=price",
    maturityAt: "2027-07-15T00:00:00.000Z",
    descRu:
      "Свежий контракт PT-USD3 до 15 июля 2027. На карточке текущая рыночная ставка PT. Итоговая доходность полной конструкции с Morpho и Fluid зависит от плавающих ставок займа и размещения USDC.",
    descEn:
      "Current PT-USD3 contract to 15 Jul 2027. The card shows the live PT market rate. The Morpho + Fluid construction depends on floating borrow and USDC deposit rates.",
    extraLinks: [
      {
        labelRu: "Morpho · залог PT-USD3 / займ USDC",
        labelEn: "Morpho · PT-USD3 collateral / USDC borrow",
        url: "https://app.morpho.org/ethereum/variable/0x46a0ae36c4f78bb6ec4e76ef6d4c6542ea61d76021886d589ad7067744248360",
      },
      {
        labelRu: "Fluid Lite USDC",
        labelEn: "Fluid Lite USDC",
        url: "https://fluid.io/1/lite/usdc?mode=deposit",
      },
    ],
  },
  {
    id: "labs-pt-strcx",
    status: "active",
    protocol: "Pendle",
    title: "PT-STRCx · Strategy",
    pair: "PT-STRCx-25FEB2027",
    chain: "Ethereum",
    chainId: 1,
    marketAddress: "0x690ce8913005210281b674191b3be87148ea12f4",
    tokenAddress: "0xed1671d417c4e6484a121913300d157aa3b6041e",
    savedAprPct: "18.4",
    liveEntryAprPct: null,
    rateKind: "pendle-live",
    rateKindLabel: "текущая рыночная ставка PT",
    rateScope: "pt-strcx",
    publishedAt: "2026-10-05",
    sourceUrl: "https://t.me/c/2520601362/292/802",
    primaryUrl:
      "https://app.pendle.finance/trade/markets/0x690ce8913005210281b674191b3be87148ea12f4/swap?chain=ethereum&view=pt&chart=price",
    maturityAt: "2027-02-25T00:00:00.000Z",
    maturityKind: "pt-issue",
    descRu:
      "Свежий контракт PT на токене STRC до 25 февраля 2027. На карточке текущая рыночная ставка PT. Долларовый результат зависит также от стоимости расчётного актива.",
    descEn:
      "Current PT on tokenized STRC to 25 Feb 2027. The card shows the live PT market rate. Dollar outcome also depends on the settlement asset price.",
    extraLinks: [],
  },
  {
    id: "labs-fxb-20261231",
    status: "active",
    protocol: "Frax Finance",
    title: "Frax Finance · FXB20261231",
    pair: "FXB20261231 / FRAX",
    chain: "Ethereum",
    chainId: 1,
    marketAddress: "0x76237bcfdbe8e06fb774663add96216961df4ff3",
    tokenAddress: "0x76237bcfdbe8e06fb774663add96216961df4ff3",
    settlementAsset: "0x853d955acef822db058eb8505911ed77f175b99e",
    savedAprPct: "16.0",
    liveEntryAprPct: null,
    rateKind: "review-saved",
    rateKindLabel: "сохранённая ставка исходного разбора",
    rateScope: "saved-fxb",
    publishedAt: "",
    sourceUrl: "https://t.me/c/2520601362/304/806",
    primaryUrl:
      "https://swap.cow.fi/#/1/limit/0x853d955acef822db058eb8505911ed77f175b99e/0x76237bcfdbe8e06fb774663add96216961df4ff3",
    maturityAt: "2027-01-01T00:00:00.000Z", // MATURITY_TIMESTAMP() 1798761600
    descRu:
      "При погашении 1 FXB конвертируется в 1 Legacy FRAX. Сохранённая ставка не гарантирует доходность в USDC или долларах. Не заменять Legacy FRAX на frxUSD или токен FRAX другого назначения.",
    descEn:
      "At maturity 1 FXB converts to 1 Legacy FRAX. The saved rate does not guarantee a USDC or dollar yield. Do not substitute frxUSD or any other FRAX token for Legacy FRAX.",
    extraLinks: [
      {
        labelRu: "График FXB/FRAX",
        labelEn: "FXB/FRAX chart",
        url: "https://www.geckoterminal.com/eth/pools/0xe035e27a8ed6842b478933820f90093d205f7098",
      },
      {
        labelRu: "Облигации Frax",
        labelEn: "Frax bonds",
        url: "https://app.frax.finance/fxb/bonds",
      },
      {
        labelRu: "Исходная стратегия",
        labelEn: "Source strategy",
        url: "https://t.me/c/2520601362/304/806",
      },
      {
        labelRu: "Инструкция по входу",
        labelEn: "Entry guide",
        url: "https://t.me/c/2520601362/304/808",
      },
    ],
  },
  {
    id: "labs-pt-reusde",
    status: "active",
    protocol: "Pendle",
    title: "Pendle · PT-reUSDe",
    pair: "PT-reUSDe-20MAY2027",
    chain: "Ethereum",
    chainId: 1,
    marketAddress: "0x899b60ae42ae741644bfad6040b4d26042ffaa68",
    tokenAddress: "0xb47e4d803e3bc8bc3c1544bfdf0edb029a6ad120",
    savedAprPct: "12.9",
    liveEntryAprPct: null,
    rateKind: "pendle-live",
    rateKindLabel: "текущая рыночная ставка PT",
    rateScope: "pt-only",
    publishedAt: "",
    sourceUrl: "",
    primaryUrl:
      "https://app.pendle.finance/trade/markets/0x899b60ae42ae741644bfad6040b4d26042ffaa68/swap?chain=ethereum&view=pt&chart=price",
    maturityAt: "2027-05-20T00:00:00.000Z",
    descRu: "Свежий контракт PT-reUSDe до 20 мая 2027. На карточке текущая рыночная ставка PT.",
    descEn: "Current PT-reUSDe contract to 20 May 2027. The card shows the live PT market rate.",
    extraLinks: [],
  },
  {
    id: "labs-looping-pt-usd3-usdt",
    status: "active",
    protocol: "Pendle",
    title: "Looping · PT-USD3 — USDT",
    pair: "PT-USD3 / USDT 7.5x",
    chain: "Ethereum",
    chainId: 1,
    marketAddress: "0x386c162c69e984876c877cf6b75fc2ec507b247e",
    tokenAddress: "0xd59836101ff3b1dfb1da95ba541a68ae3d5fd76e",
    wallet: "",
    leverage: 7.5,
    openDateMs: Date.parse("2026-12-22T00:00:00.000Z"),
    launchDate: "2026-12-22",
    savedAprPct: "54.9",
    liveEntryAprPct: null,
    rateKind: "daily-average",
    rateKindLabel: "среднее дневных ставок с запуска",
    rateScope: "pendle-looping-usd3-usdt",
    publishedAt: "",
    sourceUrl: "",
    primaryUrl: "https://app.pendle.finance/trade/looping?chain=ethereum",
    maturityAt: "2027-07-15T00:00:00.000Z",
    descRu:
      "Looping свежего PT-USD3 против USDT на Morpho, плечо 7,5×. Цифра на карточке — среднее дневных снимков Pendle с 22 декабря 2026, а не ставка истекшего декабрьского контракта.",
    descEn:
      "Looping the current PT-USD3 vs USDT on Morpho at 7.5×. The card rate is the mean of daily Pendle snapshots since 22 Dec 2026, not the expired December contract.",
    extraLinks: [
      {
        labelRu: "Morpho · PT-USD3 / USDT",
        labelEn: "Morpho · PT-USD3 / USDT",
        url: "https://app.morpho.org/ethereum/variable/0x31574e41d775153b4eff2f32f6c00a0bc021d62b61132935a21ccc561cd7d882",
      },
      {
        labelRu: "PT-USD3 на Pendle",
        labelEn: "PT-USD3 on Pendle",
        url: "https://app.pendle.finance/trade/markets/0x386c162c69e984876c877cf6b75fc2ec507b247e/swap?chain=ethereum&view=pt",
      },
    ],
  },
];

function normalizeAddr(value) {
  const m = String(value || "")
    .toLowerCase()
    .match(/0x[a-f0-9]{40}/);
  return m ? m[0] : "";
}

function isDisabledCurveMonadPool(tool) {
  const blob = [
    tool && tool.link,
    tool && tool.pair,
    tool && tool.name,
    tool && tool.platform,
    tool && tool.desc,
  ]
    .map((x) => String(x || "").toLowerCase())
    .join(" ");
  return blob.includes(DISABLED_CURVE_MONAD_LP);
}

function isSavedReviewRate(tool) {
  return !!(tool && tool.rateKind === "review-saved");
}

function parseMaturityMs(maturityAt) {
  const n = Date.parse(maturityAt);
  return Number.isFinite(n) ? n : NaN;
}

function labsStrategyStatus(strategy, nowMs) {
  if (!strategy) return "disabled";
  if (strategy.status === "disabled") return "disabled";
  if (strategy.status === "matured") return "matured";
  const now = nowMs == null ? Date.now() : nowMs;
  const mat = parseMaturityMs(strategy.maturityAt);
  if (Number.isFinite(mat) && now >= mat) return "matured";
  return strategy.status === "active" ? "active" : "disabled";
}

function isLabsStrategyLive(strategy, nowMs) {
  return labsStrategyStatus(strategy, nowMs) === "active";
}

const MONTHS = {
  JAN: 0,
  FEB: 1,
  MAR: 2,
  APR: 3,
  MAY: 4,
  JUN: 5,
  JUL: 6,
  AUG: 7,
  SEP: 8,
  OCT: 9,
  NOV: 10,
  DEC: 11,
};

function expiryMsFromLabel(text) {
  const s = String(text || "");
  let m = s.match(/(20\d{2})-(\d{2})-(\d{2})/);
  if (m) return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  m = s.match(/(\d{1,2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)(20\d{2})/i);
  if (!m) return NaN;
  return Date.UTC(Number(m[3]), MONTHS[m[2].toUpperCase()], Number(m[1]));
}

function sheetRowExpired(tool, nowMs) {
  if (!tool || tool.strategyId) return false;
  const blob = [tool.pair, tool.name, tool.platform, tool.desc].join(" ");
  const exp = expiryMsFromLabel(blob);
  if (!Number.isFinite(exp)) return false;
  const now = nowMs == null ? Date.now() : nowMs;
  return now >= exp;
}

function isLabsToolLive(tool, nowMs) {
  if (!tool) return false;
  if (isDisabledCurveMonadPool(tool)) return false;
  return (
    labsStrategyStatus(
      {
        status: tool.strategyStatus || tool.status,
        maturityAt: tool.maturityAt,
      },
      nowMs,
    ) === "active"
  );
}

function isWalletLiveRate(tool) {
  return !!(tool && tool.rateKind === "wallet-live");
}

function isDailyAverageRate(tool) {
  return !!(tool && tool.rateKind === "daily-average");
}

function isPendleLiveRate(tool) {
  return !!(tool && tool.rateKind === "pendle-live");
}

function usesLiveRefresh(tool) {
  return isWalletLiveRate(tool) || isDailyAverageRate(tool) || isPendleLiveRate(tool);
}

function computeWalletLiveApy(costUsd, currentUsd, openDateMs, nowMs) {
  const cost = Number(costUsd);
  const current = Number(currentUsd);
  const open = Number(openDateMs);
  const now = nowMs == null ? Date.now() : nowMs;
  if (!(cost > 0) || !Number.isFinite(current) || !(open > 0)) return null;
  const days = Math.max((now - open) / 86400000, 1 / 24);
  const retPct = ((current - cost) / cost) * 100;
  return retPct * (365 / days);
}

function formatApyOneDecimal(n) {
  if (!Number.isFinite(n)) return "";
  return String(Math.round(n * 10) / 10);
}

function labsStableToTool(strategy, nowMs) {
  const live = usesLiveRefresh(strategy);
  return {
    id: strategy.id,
    strategyId: strategy.id,
    categoryId: "stables",
    name: strategy.title,
    platform: strategy.title,
    protocol: strategy.protocol,
    pair: strategy.pair,
    savedAprPct: live ? "" : strategy.savedAprPct,
    liveEntryAprPct: strategy.liveEntryAprPct == null ? null : String(strategy.liveEntryAprPct),
    apy: strategy.savedAprPct,
    chain: strategy.chain,
    chainId: strategy.chainId || 1,
    link: strategy.primaryUrl,
    primaryUrl: strategy.primaryUrl,
    extraLinks: strategy.extraLinks,
    desc: strategy.descRu,
    descEn: strategy.descEn,
    rateKind: strategy.rateKind,
    rateKindLabel: strategy.rateKindLabel || "сохранённая ставка исходного разбора",
    rateScope: strategy.rateScope || "",
    publishedAt: strategy.publishedAt || "",
    sourceUrl: strategy.sourceUrl,
    maturityAt: strategy.maturityAt,
    maturityKind: strategy.maturityKind || "",
    strategyStatus: labsStrategyStatus(strategy, nowMs),
    marketAddress: strategy.marketAddress,
    tokenAddress: strategy.tokenAddress,
    settlementAsset: strategy.settlementAsset || "",
    wallet: strategy.wallet || "",
    costBasisUsd: strategy.costBasisUsd == null ? "" : strategy.costBasisUsd,
    openDateMs: strategy.openDateMs || 0,
    leverage: strategy.leverage == null ? "" : strategy.leverage,
    launchDate: strategy.launchDate || "",
    skipTvl: true,
    status: labsStrategyStatus(strategy, nowMs),
  };
}

async function fetchJsonOk(url, timeoutMs) {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer =
    ctrl && timeoutMs
      ? setTimeout(function () {
          ctrl.abort();
        }, timeoutMs)
      : null;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "DeFi-Compass/1.0" },
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function claimUsdFromPendleLp(lp, market) {
  const claims = (lp && lp.claimTokenAmounts) || [];
  const rewards = (market && market.rewardTokens) || [];
  const priceByAddr = {};
  rewards.forEach(function (tok) {
    const addr = normalizeAddr(tok && tok.address);
    const px = Number(tok && tok.price && tok.price.usd);
    if (addr && Number.isFinite(px)) priceByAddr[addr] = px;
  });
  let usd = 0;
  claims.forEach(function (c) {
    const addr = normalizeAddr(c && (c.token || c.address));
    const amount = Number(c && c.amount) / 1e18;
    const px = priceByAddr[addr];
    if (Number.isFinite(amount) && Number.isFinite(px)) usd += amount * px;
  });
  return usd;
}

async function refreshLabsLiveWalletRates(tools, nowMs) {
  const now = nowMs == null ? Date.now() : nowMs;
  const list = tools || [];
  const jobs = list.filter(isWalletLiveRate);
  if (!jobs.length) return list;
  await Promise.all(
    jobs.map(async function (tool) {
      const wallet = String(tool.wallet || "").toLowerCase();
      const market = normalizeAddr(tool.marketAddress);
      const chainId = tool.chainId || 1;
      if (!wallet || !market) return;
      const posUrl = `https://api-v2.pendle.finance/core/v1/dashboard/positions/database/${wallet}`;
      const mktUrl = `https://api-v2.pendle.finance/core/v1/${chainId}/markets/${market}`;
      const [pos, mkt] = await Promise.all([fetchJsonOk(posUrl, 8000), fetchJsonOk(mktUrl, 8000)]);
      let lp = null;
      let closed = false;
      for (const chainEntry of (pos && pos.positions) || []) {
        for (const op of chainEntry.openPositions || []) {
          const id = String(op.marketId || "").toLowerCase();
          if (id.indexOf(market) >= 0) {
            lp = op.lp;
            break;
          }
        }
        if (!lp) {
          for (const op of chainEntry.closedPositions || []) {
            const id = String(op.marketId || "").toLowerCase();
            if (id.indexOf(market) >= 0) closed = true;
          }
        }
      }
      if (!lp) {
        if (closed) {
          tool.status = "matured";
          tool.strategyStatus = "matured";
          tool.apy = "";
        }
        return;
      }
      const lpUsd = Number(lp.valuation || 0);
      const claimUsd = claimUsdFromPendleLp(lp, mkt);
      const current = lpUsd + claimUsd;
      const apy = computeWalletLiveApy(tool.costBasisUsd, current, tool.openDateMs, now);
      if (apy == null) return;
      tool.apy = formatApyOneDecimal(apy);
      tool.currentValueUsd = current;
      tool.claimUsd = claimUsd;
      tool.daysWorked = Math.max((now - Number(tool.openDateMs)) / 86400000, 0);
      const daysFloor = Math.floor(tool.daysWorked);
      const hours = Math.floor(tool.daysWorked * 24);
      tool.period = hours < 72 ? hours + " ч" : daysFloor + " дн";
      const marketApy = Number(mkt && mkt.aggregatedApy);
      if (Number.isFinite(marketApy)) {
        tool.liveEntryAprPct = formatApyOneDecimal(marketApy * 100);
      }
    }),
  );
  return list;
}

async function refreshLabsPendleMarketRates(tools) {
  const list = tools || [];
  const jobs = list.filter(isPendleLiveRate);
  if (!jobs.length) return list;
  await Promise.all(
    jobs.map(async function (tool) {
      const market = normalizeAddr(tool.marketAddress);
      const chainId = tool.chainId || 1;
      if (!market) return;
      const mkt = await fetchJsonOk(
        `https://api-v2.pendle.finance/core/v1/${chainId}/markets/${market}`,
        8000,
      );
      const implied = Number(mkt && mkt.impliedApy);
      if (!Number.isFinite(implied) || implied < 0) return;
      tool.apy = formatApyOneDecimal(implied * 100);
      tool.apySource = "pendle-live";
      tool.liveEntryAprPct = tool.apy;
      tool.savedAprPct = "";
    }),
  );
  return list;
}

async function refreshLabsDailyAverageRates(tools, nowMs, options) {
  const now = nowMs == null ? Date.now() : nowMs;
  const persist = !!(options && options.persist);
  const list = tools || [];
  const jobs = list.filter(isDailyAverageRate);
  if (!jobs.length) return list;
  const store = dailyApyStore();
  let history = {};
  try {
    if (options && options.history) history = options.history;
    else if (persist) history = await store.loadDailyApyHistory();
    else history = store.loadSeedFile();
  } catch {
    history = store.loadSeedFile();
  }
  await Promise.all(
    jobs.map(async function (tool) {
      const id = tool.strategyId || tool.id;
      const leverage = Number(tool.leverage || DEFAULT_LEVERAGE);
      const launch = tool.launchDate || utcDateKey(tool.openDateMs);
      let rows = history[id] || [];
      const live = await fetchUsd3UsdtLoopingSnapshot(leverage, now, tool.tokenAddress);
      if (live) {
        rows = mergeDailyRows(rows, [Object.assign({ strategyId: id }, live)]);
        const today = utcDateKey(now);
        const alreadyLive = (history[id] || []).some(function (r) {
          return r && r.date === today && r.source === "pendle-live";
        });
        if (persist && !alreadyLive) {
          try {
            history = await store.upsertDailySnapshot(id, live);
            rows = history[id] || rows;
          } catch (e) {
            console.warn("[labs-daily-apy] upsert", e && e.message);
          }
        }
      }
      const fromLaunch = rows.filter(function (r) {
        return String(r.date) >= String(launch);
      });
      const mean = meanApyPct(fromLaunch, launch);
      if (mean == null) return;
      tool.apy = formatApyOneDecimal(mean);
      tool.savedAprPct = "";
      tool.sampleCount = fromLaunch.length;
      tool.dailyApyHistory = fromLaunch.map(function (r) {
        return { date: r.date, apyPct: Number(r.apyPct) };
      });
      tool.daysWorked = Math.max(
        (now - Number(tool.openDateMs || Date.parse(launch))) / 86400000,
        0,
      );
      tool.period = tool.sampleCount + " дн";
      if (live && Number.isFinite(live.apyPct)) {
        tool.liveEntryAprPct = formatApyOneDecimal(live.apyPct);
      }
    }),
  );
  return list;
}

function dropInactiveLabsTools(tools, nowMs) {
  return (tools || []).filter(function (t) {
    if (!t) return false;
    if (t.status === "matured" || t.strategyStatus === "matured") return false;
    if (t.strategyId && !isLabsToolLive(t, nowMs)) return false;
    if (sheetRowExpired(t, nowMs)) return false;
    return true;
  });
}

async function refreshAllLabsLiveRates(tools, nowMs, options) {
  let list = await refreshLabsLiveWalletRates(tools, nowMs);
  list = await refreshLabsPendleMarketRates(list);
  list = await refreshLabsDailyAverageRates(list, nowMs, options);
  return dropInactiveLabsTools(list, nowMs);
}

function applyLabsStableCatalog(tools, nowMs) {
  const now = nowMs == null ? Date.now() : nowMs;
  const knownIds = new Set(LABS_STABLE_STRATEGIES.map((s) => s.id));
  const knownAddrs = new Set(
    LABS_STABLE_STRATEGIES.map((s) => normalizeAddr(s.marketAddress)).filter(Boolean),
  );
  const incomingById = {};
  (tools || []).forEach((t) => {
    if (t && t.strategyId && knownIds.has(t.strategyId)) incomingById[t.strategyId] = t;
  });
  const base = (tools || []).filter((t) => {
    if (isDisabledCurveMonadPool(t)) return false;
    if (sheetRowExpired(t, now)) return false;
    if (t && t.strategyId && knownIds.has(t.strategyId)) return false;
    const addr = normalizeAddr(t && t.link);
    if (addr && knownAddrs.has(addr) && !(t && t.strategyId)) return false;
    return true;
  });
  LABS_STABLE_STRATEGIES.forEach((s) => {
    if (!isLabsStrategyLive(s, now)) return;
    const hydrated = incomingById[s.id];
    if (hydrated && (hydrated.status === "matured" || hydrated.strategyStatus === "matured")) {
      return;
    }
    if (hydrated && usesLiveRefresh(s) && hydrated.apy) {
      base.push(hydrated);
      return;
    }
    const row = labsStableToTool(s, now);
    if (usesLiveRefresh(s)) {
      row.savedAprPct = "";
      row.apy = String(s.savedAprPct || "0");
    } else {
      row.savedAprPct = String(s.savedAprPct);
      row.apy = row.savedAprPct;
    }
    row.liveEntryAprPct = s.liveEntryAprPct == null ? null : String(s.liveEntryAprPct);
    base.push(row);
  });
  return dropInactiveLabsTools(base, now);
}

module.exports = {
  DISABLED_CURVE_MONAD_LP,
  LABS_STABLE_STRATEGIES,
  isDisabledCurveMonadPool,
  labsStrategyStatus,
  isSavedReviewRate,
  isWalletLiveRate,
  isDailyAverageRate,
  isPendleLiveRate,
  usesLiveRefresh,
  isLabsStrategyLive,
  isLabsToolLive,
  labsStableToTool,
  applyLabsStableCatalog,
  computeWalletLiveApy,
  loopingApyPct,
  expiryMsFromLabel,
  sheetRowExpired,
  refreshLabsLiveWalletRates,
  refreshLabsPendleMarketRates,
  refreshLabsDailyAverageRates,
  refreshAllLabsLiveRates,
  dropInactiveLabsTools,
};
