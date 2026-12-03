/**
 * SolCheck Core — Plain-English Token Nutrition Label Engine
 * Translates CoinGecko Onchain API + Solana Mainnet-Beta RPC into 5th-grade safety grades (A–F).
 * Zero runtime dependencies (Node.js 18+).
 */

const API_KEY = process.env.COINGECKO_API_KEY || "";
const API_BASE = API_KEY
  ? "https://pro-api.coingecko.com/api/v3/onchain"
  : "https://api.geckoterminal.com/api/v2";
const SOLANA_RPC =
  process.env.SOLANA_RPC_URL || "https://solana-rpc.publicnode.com";

const HEADERS = {
  accept: "application/json",
  "user-agent": "solcheck-consumer-app/1.0",
  ...(API_KEY ? { "x-cg-pro-api-key": API_KEY } : {}),
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(Number(v)) ? Number(v) : lo));

async function getJson(path, query = {}) {
  const url = new URL(`${API_BASE}${path.startsWith("/") ? path : "/" + path}`);
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 9000);
  try {
    const res = await fetch(url, { headers: HEADERS, signal: ctrl.signal });
    if (!res.ok) throw new Error(`CoinGecko HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

export function parsePoolToToken(item) {
  const a = item?.attributes || item || {};
  const tx = a.transactions?.h24 || {};
  const baseMint = (item?.relationships?.base_token?.data?.id || a.baseMint || "").replace(/^solana_/, "");
  const name = a.name || "Unknown Token / SOL";
  const symbol = name.split("/")[0].trim();
  const ageHours = a.pool_created_at
    ? Math.max(0.2, (Date.now() - Date.parse(a.pool_created_at)) / 3_600_000)
    : Number(a.ageHours || 120);

  return {
    symbol,
    pairName: name,
    dex: (item?.relationships?.dex?.data?.id || a.dex || "solana").toUpperCase(),
    poolAddress: a.address || item?.id?.replace(/^solana_/, "") || "",
    baseMint,
    priceUsd: parseFloat(a.base_token_price_usd ?? a.priceUsd) || 0,
    liquidityUsd: parseFloat(a.reserve_in_usd ?? a.liquidityUsd) || 0,
    volume24hUsd: parseFloat(a.volume_usd?.h24 ?? a.volume24hUsd) || 0,
    change24h: parseFloat(a.price_change_percentage?.h24 ?? a.change24h) || 0,
    buys24h: Number(tx.buys ?? a.buys24h) || 0,
    sells24h: Number(tx.sells ?? a.sells24h) || 0,
    ageHours,
  };
}

export async function searchTokenPlain(query) {
  const json = await getJson("/search/pools", { query: String(query).trim(), network: "solana", page: 1 });
  const list = Array.isArray(json?.data) ? json.data : [];
  return list.map(parsePoolToToken);
}

export async function fetchTrendingTokens() {
  const json = await getJson("/networks/solana/trending_pools", { page: 1 });
  const list = Array.isArray(json?.data) ? json.data : [];
  return list.map(parsePoolToToken);
}

export async function checkSolanaMintPlain(mintAddress) {
  if (!mintAddress || mintAddress.length < 32) {
    return { verified: false, canPrintMore: null, canFreezeWallet: null };
  }
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 7000);
  try {
    const res = await fetch(SOLANA_RPC, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getAccountInfo",
        params: [mintAddress, { encoding: "jsonParsed" }],
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
    const json = await res.json();
    const info = json?.result?.value?.data?.parsed?.info || {};
    return {
      verified: true,
      canPrintMore: Boolean(info.mintAuthority),
      canFreezeWallet: Boolean(info.freezeAuthority),
      decimals: Number(info.decimals ?? 6),
    };
  } catch (err) {
    return { verified: false, reason: err.message, canPrintMore: null, canFreezeWallet: null };
  } finally {
    clearTimeout(t);
  }
}

/**
 * Generates an everyday 5th-grade "Token Nutrition Label" (Score 0-100, Grade A-F).
 */
export function buildNutritionLabel(token, mintCheck = null, testSellUsd = 500) {
  const liq = Math.max(0, Number(token.liquidityUsd) || 0);
  const vol = Math.max(0, Number(token.volume24hUsd) || 0);
  const buys = Math.max(0, Number(token.buys24h) || 0);
  const sells = Math.max(0, Number(token.sells24h) || 0);
  const totalTx = buys + sells;
  const buyPct = totalTx > 0 ? Math.round((buys / totalTx) * 100) : 50;
  const volToLiq = liq > 0 ? vol / liq : 99;
  const ageH = Math.max(0.1, Number(token.ageHours) || 24);
  const ch24 = Number(token.change24h) || 0;

  // Constant-product exit cost estimate when selling testSellUsd
  const halfPool = Math.max(1, liq * 0.5);
  const exitLossPct = Number(((testSellUsd / (halfPool + testSellUsd)) * 100).toFixed(2));
  const exitKeepUsd = Math.max(0, Number((testSellUsd * (1 - exitLossPct / 100)).toFixed(2)));

  let score = 96;
  const warnings = [];
  const highlights = [];

  // 1. Cash-out ease (0 to -38 pts)
  if (liq < 5_000) {
    score -= 38;
    warnings.push(`Tiny cash pool ($${Math.round(liq).toLocaleString()}): selling $${testSellUsd} could lose ${exitLossPct.toFixed(1)}% instantly.`);
  } else if (liq < 25_000) {
    score -= 24;
    warnings.push(`Small cash pool ($${Math.round(liq).toLocaleString()}): big sellers can crash the price fast.`);
  } else if (liq < 100_000) {
    score -= 10;
  } else {
    highlights.push(`Strong cash pool ($${liq >= 1e6 ? (liq / 1e6).toFixed(2) + "M" : Math.round(liq / 1e3) + "K"}): easy to cash out $${testSellUsd}.`);
  }

  // 2. Age & Track Record (0 to -22 pts)
  if (ageH < 6) {
    score -= 22;
    warnings.push(`Brand-new coin (${ageH.toFixed(1)} hours old): most scams happen in the first 6 hours.`);
  } else if (ageH < 72) {
    score -= 11;
    warnings.push(`Very young coin (${Math.round(ageH)} hours old): still unproven.`);
  } else {
    highlights.push(`Survived ${Math.round(ageH / 24)} days on Solana without disappearing.`);
  }

  // 3. Solana On-Chain Creator Powers (0 to -35 pts)
  if (mintCheck?.verified) {
    if (mintCheck.canPrintMore) {
      score -= 25;
      warnings.push("DANGER: Creator can still print unlimited free coins at any time.");
    } else {
      highlights.push("Minting locked forever — nobody can print extra coins.");
    }
    if (mintCheck.canFreezeWallet) {
      score -= 25;
      warnings.push("DANGER: Creator has Freeze Power and can lock your wallet from selling.");
    } else {
      highlights.push("Freeze power disabled — your wallet cannot be locked.");
    }
  }

  // 4. Bot Churn & Selling Stampede
  if (volToLiq > 18) {
    score -= 15;
    warnings.push(`Suspicious trading frenzy (${volToLiq.toFixed(1)}x turnover): possible wash-trading bots.`);
  }
  if (totalTx >= 20 && buyPct < 42) {
    score -= 12;
    warnings.push(`More people dumping than buying today (${100 - buyPct}% sells).`);
  }
  if (ch24 < -30) {
    score -= 10;
    warnings.push(`Dropped ${Math.abs(ch24).toFixed(0)}% in the last 24 hours.`);
  }

  score = Math.round(clamp(score, 5, 99));

  let grade = "A";
  let headline = "Looks Healthy for Beginners";
  let verdictColor = "#15803d";
  if (score < 40) {
    grade = "F";
    headline = "High Trap Danger — Do Not Buy Blindly";
    verdictColor = "#dc2626";
  } else if (score < 58) {
    grade = "D";
    headline = "Risky — Only Spend Money You Can Lose";
    verdictColor = "#ea580c";
  } else if (score < 74) {
    grade = "C";
    headline = "Mixed Signals — Double Check First";
    verdictColor = "#ca8a04";
  } else if (score < 86) {
    grade = "B";
    headline = "Mostly Solid — Normal Crypto Swings";
    verdictColor = "#0284c7";
  }

  const eli5Summary =
    grade === "A" || grade === "B"
      ? `${token.symbol} looks relatively safe to trade. If you sold $${testSellUsd} right now, you'd keep about $${exitKeepUsd} (${exitLossPct}% cost). ${mintCheck?.verified && !mintCheck.canPrintMore ? "The creator cannot print extra coins or freeze your wallet." : ""}`
      : `Be careful with ${token.symbol} (Grade ${grade}). ${warnings[0] || "It has elevated early-stage risks."} Selling $${testSellUsd} right now could cost about ${exitLossPct}% in slippage.`;

  return {
    symbol: token.symbol,
    pairName: token.pairName,
    baseMint: token.baseMint,
    priceUsd: token.priceUsd,
    change24h: ch24,
    score,
    grade,
    headline,
    verdictColor,
    testSellUsd,
    exitLossPct,
    exitKeepUsd,
    buyPct,
    sellPct: 100 - buyPct,
    totalTx,
    ageLabel: ageH < 48 ? `${ageH.toFixed(1)} hours old` : `${Math.round(ageH / 24)} days old`,
    mintCheck: mintCheck || { verified: false, canPrintMore: null, canFreezeWallet: null },
    warnings,
    highlights,
    eli5Summary,
  };
}

export default {
  parsePoolToToken,
  searchTokenPlain,
  fetchTrendingTokens,
  checkSolanaMintPlain,
  buildNutritionLabel,
};
