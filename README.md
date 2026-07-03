# URL Reputation Analyzer

A lightweight, database-free web app that scans a URL for phishing / malware
risk indicators and returns a 0–100 risk score with a human-readable
breakdown. Built with Next.js 15 (App Router), TypeScript, and Tailwind CSS,
deployable to Vercel with zero configuration.


## Vercel 

https://url-reputation-analyzer.vercel.app/

## Features

- **URL validation & normalization** — accepts bare domains or full URLs
- **Heuristic checks**: HTTPS usage, domain/TLD reputation, IP-based hosting
  detection, URL length, subdomain depth, suspicious characters/encoding
- **SSL certificate validity** via a live TLS handshake
- **WHOIS domain age** via a raw WHOIS lookup (best-effort, graceful fallback)
- **Optional threat-intel lookups**: Google Safe Browsing, VirusTotal,
  IPQualityScore — each is skipped gracefully if its API key isn't set
- **Risk score (0–100) and level** (Safe / Low / Medium / High / Malicious)
- **Reasons and security recommendations** generated from the findings
- **Copy results** to clipboard and **download a PDF report**
- **Scan history** stored entirely in `localStorage` (no backend persistence)
- **Dark / light mode**, fully responsive, keyboard-accessible

## Stack

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS
- Vercel Serverless Function (Node.js runtime) at `POST /api/analyze`
- No database, no authentication

## Getting started

```bash
npm install
cp .env.example .env.local   # optional: add threat-intel API keys
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

All variables are **optional**. Without them the app still returns full
results from its built-in heuristic checks; only the threat-intel section
is skipped per-provider. See `.env.example` for details:

| Variable | Purpose |
|---|---|
| `GOOGLE_SAFE_BROWSING_API_KEY` | Google Safe Browsing v4 lookups |
| `VIRUSTOTAL_API_KEY` | VirusTotal v3 URL reputation |
| `IPQUALITYSCORE_API_KEY` | IPQualityScore URL risk lookups |
| `CHECK_TIMEOUT_MS` | Per-check timeout in ms (default `5000`) |

## API

### `POST /api/analyze`

Request body:

```json
{ "url": "https://example.com" }
```

Response body:

```json
{
  "url": "https://example.com",
  "normalizedUrl": "https://example.com/",
  "domain": "example.com",
  "tld": "com",
  "isIp": false,
  "score": 12,
  "risk": "Safe",
  "checks": [ { "id": "https", "label": "HTTPS Encryption", "status": "pass", "...": "..." } ],
  "reasons": ["No significant risk indicators were found."],
  "recommendations": ["No action needed — this link shows no significant risk indicators."],
  "threatIntel": [ { "provider": "Google Safe Browsing", "configured": false, "...": "..." } ],
  "analyzedAt": "2026-07-03T12:00:00.000Z"
}
```

Errors return `{ "error": string, "details"?: string }` with an appropriate
HTTP status (`400`/`422` for invalid input, `500` for unexpected failures).

## Folder structure

```
src/
  app/
    api/analyze/route.ts   # POST /api/analyze (Node.js runtime)
    layout.tsx              # fonts, metadata, theme bootstrap
    page.tsx                 # single-page UI
    globals.css
  components/                # presentational React components
  hooks/                       # useTheme, useHistory (localStorage)
  lib/
    analyzers/                 # one module per check category
      urlChecks.ts
      domainChecks.ts
      sslCheck.ts
      whoisCheck.ts
      threatIntel.ts
      scoring.ts
    types.ts
    constants.ts
    utils.ts
```

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import it in Vercel — framework preset `Next.js` is auto-detected.
3. Add any of the optional environment variables under
   **Project Settings → Environment Variables**.
4. Deploy. The `/api/analyze` route runs as a Node.js serverless function
   (required for the raw `net`/`tls` sockets used by the WHOIS/SSL checks).

## Notes & limitations

- WHOIS and SSL checks perform live network calls from the serverless
  function and are time-boxed (`CHECK_TIMEOUT_MS`) to stay within Vercel's
  execution limits; they degrade to `"unknown"` rather than failing the
  whole request.
- This tool provides a heuristic risk signal, not a certified security
  verdict. Always apply independent judgment for high-stakes decisions.
- No data is persisted server-side; scan history lives only in the
  visitor's browser via `localStorage`.
