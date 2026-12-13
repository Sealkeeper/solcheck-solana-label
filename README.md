# SolCheck — The 3-Second "Nutrition Label" for Any Solana Coin

[![Live API & Engine CI](https://github.com/Sealkeeper/solcheck-solana-label/actions/workflows/ci.yml/badge.svg)](https://github.com/Sealkeeper/solcheck-solana-label/actions/workflows/ci.yml)

> **Superteam × CoinGecko `Long Tail` Solana Hackathon — Consumer Apps Track**
> **Live Interactive App**: **[https://sealkeeper.github.io/solcheck-solana-label/](https://sealkeeper.github.io/solcheck-solana-label/)**
> **Video Demo (30s Narrated Walkthrough)**: **[https://youtu.be/myULW1zaiCA](https://youtu.be/myULW1zaiCA)** ([Backup HD Web Player](https://sealkeeper.github.io/solcheck-solana-label/demo.html))
> **Data Attribution**: Live Solana prices, liquidity pools & 24h charts powered by **[CoinGecko API](https://www.coingecko.com/en/api)** & GeckoTerminal.

![SolCheck Safe Coin Nutrition Label](docs/label-safe.png)

---

## Why SolCheck Exists (Built for Everyday Beginners)

Everyday newcomers buying their first Solana coin get burned because existing crypto tools look like intimidating Wall Street terminals filled with jargon (`FDV/Liq`, `slippage bps`, `JSON-RPC`, `mintAuthority`).

**SolCheck** works like **Yuka (food nutrition scanner) for Solana**: paste any coin name or Solana address and get a crystal-clear **FDA-style Token Nutrition Label (`Grade A–F`)** in 3 seconds—using 5th-grade plain English:
- **"Can I cash out \$500 right now without losing money?"** (interactive \$50 / \$200 / \$500 / \$2,000 / \$10,000 exit simulator)
- **"Can the creator print unlimited free coins?"** (live Solana Mainnet verification)
- **"Can the creator freeze my wallet?"** (live Solana Mainnet verification)
- **One-Tap Shareable PNG Label** to warn friends in WhatsApp / Telegram / X
- **Read Aloud (Explain Like I'm 5)** using browser speech synthesis
- **1-Click Wallet Health Checkup** grading every coin in a user's Phantom/Solflare wallet (plus a 1-click Demo Beginner Wallet so anyone can try it with zero setup!)

---

## System Architecture

```mermaid
flowchart LR
  U["Everyday User / Phantom Wallet"] --> UI["SolCheck Web App (FDA Label UI)"]
  UI -->|"Trending / Search / 24h OHLCV"| CG["CoinGecko Onchain API"]
  UI -->|"getAccountInfo (jsonParsed) & Token Accounts"| SOL["Solana Mainnet-Beta RPC"]
  CG --> ENG["Plain-English Grading Engine (A-F + Cash-Out Slippage)"]
  SOL --> ENG
  ENG --> OUT["Shareable PNG Card / ELI5 Speech / Jupiter Safe Guard"]
```

---

## How CoinGecko API is Used

SolCheck queries the **CoinGecko Onchain API** (`https://pro-api.coingecko.com/api/v3/onchain` via optional `COINGECKO_API_KEY`, with automatic zero-config fallback to public **GeckoTerminal v2 API** `https://api.geckoterminal.com/api/v2`):

| CoinGecko Endpoint | Plain-English Consumer Feature |
| :--- | :--- |
| `GET /networks/solana/trending_pools` | Powers the **"🔥 Trending on Solana Right Now"** 1-tap cards on the home screen. |
| `GET /search/pools?query={q}&network=solana` | Instant search by everyday ticker (`BONK`, `JUP`, `WIF`, `TRUMP`) or pasted Solana address, automatically picking the deepest pool. |
| `GET /networks/solana/pools/{addr}/ohlcv/hour` | Draws the clean **24-Hour Price Mood** sparkline chart. |
| Pool reserves, 24h volume & buy/sell counts | Translated into plain-English **Cash-Out Exit Cost (`$500 -> keep $499`)**, **Today's Crowd Mood Tug-of-War Bar**, and **Bot Churn Reality Check**. |

All UI screens prominently credit **[CoinGecko API](https://www.coingecko.com/en/api)** per the official CoinGecko Attribution Guide.

---

## How Solana is Used

SolCheck connects directly to **Solana Mainnet-Beta** (`https://solana-rpc.publicnode.com` with fallback to `https://api.mainnet-beta.solana.com`):
1. **Live SPL Mint & Freeze Authority Verification (`getAccountInfo` with `jsonParsed`)**: Translates raw on-chain SPL mint fields into plain-English beginner answers (*"Can creator print free coins? No — Locked Forever ✓"* vs *"🚨 YES — Creator Can Print Unlimited!"*).
2. **Read-Only Phantom / Solflare Wallet Health Checkup (`window.solana.connect()` + `getTokenAccountsByOwner`)**: Scans a newcomer's Solana wallet without ever asking them to sign a transaction, pairing each SPL token with live CoinGecko market depth to produce an overall **Wallet Health Score (0–100)**.
3. **Beginner-Safe Jupiter Guard**: On `Grade A–C` coins, offers a direct **Swap Safely on Jupiter ↗** button (`jup.ag/swap`); on `Grade D–F` traps, **hides the buy button** with a clear protection warning and links to Solscan.

---

## Product Screenshots

### 1. Grade A Established Solana Coin (`JUP`) — Live CoinGecko + Live Solana Mainnet Verified
![SolCheck Grade A Nutrition Label](docs/label-safe.png)

### 2. Grade F Scam Trap Detection — Instant Exit Loss Warning & Buy Button Hidden
![SolCheck Grade F Trap Warning](docs/label-danger.png)

### 3. 1-Click Beginner Wallet Health Checkup (Grades Every Coin A–F)
![SolCheck Wallet Health Checkup](docs/wallet-health.png)

---

## Local Setup & Quick Start (Zero Dependencies, Node.js 18+)

```bash
# 1. Clone the repository
git clone https://github.com/Sealkeeper/solcheck-solana-label.git
cd solcheck-solana-label

# 2. Optional environment variables (never commit real keys)
cp .env.example .env

# 3. Run automated unit + live CoinGecko + live Solana RPC tests
npm test

# 4. Open index.html directly in any browser (zero build step required!)
```

---

## Hackathon Build Scope
Built from scratch in December 2026 specifically for the **Superteam × CoinGecko Long Tail Solana Hackathon (Consumer Apps Track)**.

## License
MIT
