# Vivasayi AI — Backend

[![Test and Deploy](https://github.com/KishoreBalajiP/VivasayiAI/actions/workflows/deploy-lambda.yml/badge.svg)](https://github.com/KishoreBalajiP/VivasayiAI/actions/workflows/deploy-lambda.yml)
![Node 24](https://img.shields.io/badge/node-24-339933?logo=node.js&logoColor=white)
![AWS Lambda](https://img.shields.io/badge/AWS-Lambda%20%2B%20API%20Gateway-FF9900?logo=awslambda&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Tests](https://img.shields.io/badge/tests-1%2C148%20backend%20%C2%B7%20745%20frontend-brightgreen)

**An AI assistant for Tamil Nadu farmers — bilingual crop advice, district weather, photo diagnosis, and a crop-loss claim pipeline where AI gathers evidence but a deterministic rule engine makes every decision.**

**Live app:** [vivasayiai.vercel.app](https://vivasayiai.vercel.app) &nbsp;·&nbsp; **Frontend repo:** [VivasayiAI-Frontend](https://github.com/KishoreBalajiP/VivasayiAI-Frontend) &nbsp;·&nbsp; **Full technical report:** [docs/TECHNICAL_REPORT.md](docs/TECHNICAL_REPORT.md)

---

## Why I built this

Farmers in Tamil Nadu lose crops to floods, cyclones and pests every season, and the two things they need most are hard to get: **reliable advice in their own language**, and **a fair, explainable way to report a loss**.

I started with a simple RAG chatbot. It quickly became clear that the interesting problem was the second one. Crop-loss evidence is messy — phone photos, a scanned Tamil land record, a field boundary on a map, weather for the district, satellite images that are cloudy for weeks during the monsoon — and every source fails in its own way. If you let a language model read all of it and decide, you get decisions nobody can reproduce or explain, and an API outage turns straight into a rejection.

So I designed the system around one rule: **models produce evidence, never decisions.**

## What it does

| | |
|---|---|
| **Advisory chat** | Answers farming questions in Tamil or English (text, voice or photo). It works out what the farmer is asking, loads only the context that question needs — farm profile, a selected parcel, weather, retrieved documents — and asks a follow-up only when something essential is genuinely missing. |
| **Photo diagnosis** | Farmers upload a crop photo; Gemini vision returns likely causes and next steps. |
| **Parcels & weather** | Farmers draw field boundaries on a map. Area is computed server-side and weather follows the farm's district, not the phone's GPS. |
| **Crop-loss claims** | A farmer marks the damaged area inside a registered parcel and attaches photos and land documents. A durable job queue then runs five evidence checks (AI photo assessment, land-document reading, land-record lookup, historical weather, Sentinel-2 vegetation change). Each check becomes an explicit outcome, and a **pure, versioned rule engine** decides. |
| **Review & appeals** | Uncertain claims are *held for a human reviewer* instead of rejected. Reviewers get an admin queue, overrides and an appeals workflow; farmers see every step in a live tracker. |

## Architecture

```mermaid
flowchart LR
  FE["React + TypeScript app<br/>(Vercel)"] -->|HTTPS + Bearer JWT| GW["API Gateway"]
  FE -. presigned PUT .-> S3[("S3<br/>photos & documents")]
  GW --> L["AWS Lambda (Docker image)<br/>Express 5"]
  L --> COG["AWS Cognito<br/>Google sign-in"]
  L --> DB[("MongoDB<br/>claims · evidence · job queue · audit")]
  L --> AI["Gemini 2.5 Flash<br/>chat · vision · documents"]
  L --> RAG["Cohere embeddings<br/>+ Chroma Cloud"]
  L --> WX["Open-Meteo<br/>forecast & archive"]
  L --> SAT["Copernicus<br/>Sentinel-2"]
  DB --> Q{{"Verification jobs<br/>leases · retries"}}
  Q --> ENG["Rule engine<br/>versioned, hashed policy"]
  ENG --> DB
```

**How a claim is decided**

1. On submit, the API writes the claim's whole verification plan to a MongoDB job queue **before** responding — Lambda freezes after the response, so nothing important can run "in the background".
2. Jobs are drained by a scheduled worker, a local worker process, or a status read (at most one step per read). Leases with heartbeats and owner-checked writes mean a frozen or crashed run can never overwrite a newer one.
3. Each provider's result is stored as an **append-only evidence row** with one of seven explicit outcomes — so "provider unavailable", "no evidence" and "evidence against" are never confused.
4. A pure function applies the configured policy and records the policy id, its hash, and the evidence rows it used. Any decision can be replayed and explained later.

## Engineering decisions I'm proud of

- **Failure is never an adverse outcome.** A Gemini timeout or a cloudy satellite pass puts the claim on hold for a person; it can't produce a rejection. This is enforced by the engine and covered by tests.
- **Deterministic, auditable decisions.** Policies are versioned and hashed; a golden-replay script (`npm run eval:engine-golden`) checks that recorded decisions still reproduce byte for byte.
- **Built for serverless.** A durable queue instead of fire-and-forget promises, lazy-loaded feature routers so a cold container can answer sign-in quickly (cold import cut from **~4.0 s to ~1.6 s**), and per-request correlation ids in structured `pino` logs.
- **Security by default.** The browser never talks to Cognito's token endpoint — the backend exchanges the code and issues its own session token. Every resource is scoped to the caller's Cognito `sub` (another farmer's id returns 404), the admin role comes only from verified token claims, and retrieved text is passed to the model as fenced, untrusted data. `helmet`, a CORS allow-list, per-user rate limits and `zod` validation on every route. Mock modes are refused at boot in production.
- **Hermetic end-to-end harness.** `npm run e2e:backend` boots the real API and worker against in-memory MongoDB with fake providers and a network guard that blocks anything non-loopback. The frontend's Playwright suite runs against it, including failure scenarios (quota errors, timeouts, malformed model output).

## Results

I evaluated the system honestly, including where it falls short. Full methodology and data are in the [technical report](docs/TECHNICAL_REPORT.md#metrics-and-interpretation).

| What I measured | Result |
|---|---|
| Chat: unnecessary follow-up questions (55 spec cases) | **81.8% → 0%** vs. the previous heuristic; 29/29 intents classified correctly |
| Claims: invalid approvals under the full component gate (192 synthetic scenarios) | **0 / 190**, vs. 10 / 190 for photo-only review |
| Claims: rejections caused by an AI reading alone | **2 / 2 → 0 / 2** under the default policy |
| Parcel geometry (containment, overlap, invalid shapes) | Precision and recall 1.0 on 300 generated cases each |
| Live Sentinel-2 runs (12 real squares) | Median 2.5 s; a false "loss" on a normal harvest — which is exactly why satellite evidence is *supporting-only* |

**What I learned from the numbers:** the decision metrics measure rule enforcement on synthetic data, not real-world accuracy. Retrieval over my current knowledge base is weak (2 of 13 answerable questions got a relevant chunk) because the corpus is mostly statistics tables. Both are listed under next steps.

## Tech stack

**Backend:** Node.js 24 · Express 5 · MongoDB / Mongoose · LangChain · Google Gemini 2.5 Flash · Cohere · Chroma Cloud · Turf.js · Sharp · Zod · Pino
**Cloud:** AWS Lambda (container image on ECR) · API Gateway · S3 (presigned URLs) · Cognito · EventBridge
**Data providers:** Open-Meteo · Copernicus Data Space (Sentinel-2)
**Frontend:** React 18 · TypeScript · Vite · Tailwind CSS · MapLibre GL · i18next (Tamil/English) · Vercel
**Quality:** Vitest (1,148 backend tests) · Playwright e2e · mongodb-memory-server · GitHub Actions CI/CD

## Running it locally

**Requirements:** Node.js 24 and npm. Tests download a MongoDB binary automatically on first run.

```bash
git clone https://github.com/KishoreBalajiP/VivasayiAI.git
cd VivasayiAI
npm ci --legacy-peer-deps     # LangChain packages declare conflicting peers
npm test                      # full backend suite
```

**See a claim go from submission to decision with no external services:**

```bash
export E2E_CONTROL_TOKEN=local-demo-token-0123456789
npm run e2e:backend           # API on :18080, control server on :18081
```

Then follow the three `curl` steps in the [technical report's quick start](docs/TECHNICAL_REPORT.md#path-1-the-hermetic-backend-no-external-services).

**Run the real server:**

```bash
cp .env.example .env          # fill in MongoDB, Gemini, Cohere, Chroma, Cognito, S3
npm run seed:districts        # once
npm run dev                   # http://localhost:8000/health
npm run worker                # verification worker, in a second terminal
```

Every environment variable is documented in [ENVIRONMENT_VARIABLES.md](docs/engineering/ENVIRONMENT_VARIABLES.md).

## Deployment

Every push to `main` runs the test suite in GitHub Actions, builds a single-platform Docker image, pushes it to Amazon ECR tagged with the commit SHA, and points the Lambda at it — so any deploy can be rolled back by switching to an earlier SHA. The frontend deploys to Vercel. The scheduled verification worker has its own CloudFormation template ([infra/verification-worker.yaml](infra/verification-worker.yaml)) and runbook ([WORKER_RUNBOOK.md](docs/engineering/WORKER_RUNBOOK.md)).

## API at a glance

All responses use `{ statusCode, message, data }`. Everything except `/`, `/health` and `/auth/*` needs a Bearer session token.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/google` — exchange a Cognito code for a session token |
| Chat | `POST /chat`, `/chatsessions` (`new`, `list`, `:id/message`, `:id`, `clear/all`) |
| Farm | `GET/POST/DELETE /profile`, `GET/POST /profile/parcels` |
| Weather | `GET /weather` |
| Uploads | `POST /upload` — image upload for chat and evidence |
| Claims | `GET/POST /claims`, `GET /claims/:id/progress`, `POST /claims/:id/submit`, `withdraw`, `resubmit`, verification evidence endpoints |
| Admin | `/admin/*` — review queue, overrides, investigation (admin role only) |

Full reference: [08_API_Documentation.md](docs/architecture/08_API_Documentation.md).

## Project structure

```
index.js              Lambda + local entry point (HTTP handler and scheduled worker handler)
app.js                Express app: security middleware, routes, lazy-loaded feature routers
src/
  ai/                 prompt building, intent detection, context sufficiency, response cleanup
  rag/                ingestion, chunking, retrieval (Chroma Cloud and a local index)
  services/           claim lifecycle, verification queue, providers, rule engine, admin
  routes/ controllers/ middlewares/ models/ config/ utils/
tests/                Vitest unit and integration suites
scripts/              worker, hermetic e2e harness, evaluation and acceptance runners
infra/                CloudFormation for the scheduled worker
docs/                 architecture, ADRs, engineering guides, research and the technical report
```

## Status and next steps

This is my final-year project. It is deployed and runs end to end, but it has **not** been validated on real claims, real farmers or real land documents — please don't use it to make real compensation decisions.

Next, I want to:

- validate the claim pipeline on real, labelled cases with a domain expert;
- rebuild the knowledge base with real advisory content and measure retrieval before and after;
- add crop-calendar-aware satellite windows and Sentinel-1 radar for cloudy periods;
- enable the scheduled worker in production and add notifications so farmers don't have to check the tracker;
- integrate an authorised Tamil Nadu land-record source if one becomes available.

The full list of known issues is in [KNOWN_ISSUES.md](docs/engineering/KNOWN_ISSUES.md), and the architecture decisions (ADR-019 to ADR-024) are in [18_DECISIONS.md](docs/decisions/18_DECISIONS.md).

## About me

I'm **Kishore Balaji P**, a final-year student. I designed and built Vivasayi AI end to end — backend, frontend, cloud deployment and evaluation.

**GitHub:** [@KishoreBalajiP](https://github.com/KishoreBalajiP)
