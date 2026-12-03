import assert from "node:assert/strict";
import {
  fetchTrendingTokens,
  checkSolanaMintPlain,
  buildNutritionLabel,
} from "./solcheck_core.mjs";

async function main() {
  console.log("1) Unit test: Nutrition Label Grade A vs Grade F contrast...");
  const safeLabel = buildNutritionLabel(
    { symbol: "JUP", pairName: "JUP / USDC", liquidityUsd: 3_500_000, volume24hUsd: 4_100_000, change24h: 6.2, buys24h: 3100, sells24h: 2500, ageHours: 4000 },
    { verified: true, canPrintMore: false, canFreezeWallet: false },
    500
  );
  const trapLabel = buildNutritionLabel(
    { symbol: "SCAMX", pairName: "SCAMX / SOL", liquidityUsd: 2_800, volume24hUsd: 190_000, change24h: -42, buys24h: 120, sells24h: 490, ageHours: 1.2 },
    { verified: true, canPrintMore: true, canFreezeWallet: true },
    500
  );
  assert.equal(safeLabel.grade, "A", `Expected A, got ${safeLabel.grade}`);
  assert.equal(trapLabel.grade, "F", `Expected F, got ${trapLabel.grade}`);
  assert.ok(trapLabel.exitLossPct > 20, `Expected high exit loss, got ${trapLabel.exitLossPct}`);
  console.log(`   PASS (JUP=${safeLabel.grade}/${safeLabel.score}, SCAMX=${trapLabel.grade}/${trapLabel.score}, trap exit loss=${trapLabel.exitLossPct}%)`);

  console.log("2) Live CoinGecko Onchain API trending Solana scan...");
  const trending = await fetchTrendingTokens();
  assert.ok(trending.length >= 5, "Expected >=5 live trending Solana tokens");
  const first = trending[0];
  console.log(`   Fetched ${trending.length} live tokens. #1: ${first.symbol} (mint=${first.baseMint})`);

  console.log("3) Live Solana Mainnet-Beta RPC mint verification...");
  const mintCheck = await checkSolanaMintPlain(first.baseMint);
  console.log(`   verified=${mintCheck.verified}, canPrintMore=${mintCheck.canPrintMore}, canFreezeWallet=${mintCheck.canFreezeWallet}`);
  assert.equal(mintCheck.verified, true, "Expected live Solana RPC verification to succeed");

  const label = buildNutritionLabel(first, mintCheck, 500);
  console.log(`   Live Label: ${label.symbol} -> Grade ${label.grade} (${label.score}/100) | ${label.headline}`);
  console.log("\nALL SOLCHECK TESTS PASSED.");
}

main().catch((err) => {
  console.error("SOLCHECK TEST FAILED:", err);
  process.exit(1);
});
