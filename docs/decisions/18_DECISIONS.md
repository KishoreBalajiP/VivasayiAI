# 18 — DECISIONS (Architecture Decision Records)

> **Metadata**
> - **Title:** DECISIONS (Architecture Decision Records)
> - **Version:** 1.0
> - **Status:** `[ACTIVE]`
> - **Owner:** Engineering (all deciders)
> - **Last Reviewed:** 2026-10-17 (status notes on ADR-012, -013, -019, -020, -021, -022; ADR-023 added)
> - **Related Documents:** [AI_Product_Principles](../product/AI_Product_Principles.md) · [06_System_Architecture](../architecture/06_System_Architecture.md) · [09_AI_Architecture](../architecture/09_AI_Architecture.md) · [12_Technical_Guidelines](../engineering/12_Technical_Guidelines.md) · [13_Testing_Strategy](../engineering/13_Testing_Strategy.md)

> **Why this document exists:** Every consequential technical or product decision is recorded with its context, options considered, chosen solution, rationale, and tradeoffs. This gives new engineers the "why" behind the code and lets future decisions build on — or consciously reverse — earlier ones.
>
> **Format (ADR):** `ADR-###` · Status: `[ACCEPTED]` / `[SUPERSEDED]` / `[PROPOSED]` · Date · Deciders.

---

## ADR-001 — Serverless monolith (Express on AWS Lambda)
- **Status:** ACCEPTED · **Date:** 2025-10-21 · **Deciders:** Founding engineer

**Problem:** Deploy a small Node backend with minimal ops while it is a prototype.
**Options:**
1. Always-on VPS/container (Render/ECS/E2).
2. Serverless function (Lambda) with `serverless-http` wrapper.
3. Platform-as-a-service (Vercel serverless functions).
**Chosen:** Option 2 — Express app wrapped with `serverless-http`, deployed via Docker → ECR → Lambda, GitHub Actions (`deploy-lambda.yml`).
**Reason:** Zero server management, scales to zero, cheap at prototype scale, reuses standard Express code, and CI already exists.
**Tradeoffs:** Cold starts; module-scope init (Mongo/ChromaDB/model clients) at cold start is heavy; no WebSocket/long-lived connections; must keep container small. Mitigations planned: provisioned concurrency, lighter boot (lazy clients), measured p95.

## ADR-002 — Authentication via AWS Cognito OAuth2 (Google federation)
- **Status:** SUPERSEDED (security hardening planned) · **Date:** 2025-10-23

**Problem:** Sign-in without building username/password storage.
**Options:**
1. Firebase Auth (Google).
2. AWS Cognito user pool with Google federation (chosen).
3. Custom OAuth (Passport).
**Chosen:** Cognito authorization-code flow; frontend redirects to Cognito, exchanges code for `id_token`, stores it.
**Reason:** AWS-native (rest of infra is AWS), built-in Google federation, no password handling.
**Tradeoffs / known issues (SEC-01, SEC-06):** Backend currently calls `jwt.decode(id_token)` **without verifying signature**; tokens stored in `localStorage`; no refresh lifecycle. **Decision to harden in Phase 1:** verify signature/issuer/audience/expiry server-side and issue backend session tokens with stable `cognitoSub` identity (see ADR-013 PROPOSED).

## ADR-003 — RAG stack: Cohere embeddings + ChromaDB Cloud + Gemini
- **Status:** ACCEPTED (with planned upgrades) · **Date:** 2025-10-28

**Problem:** Ground AI answers in Tamil Nadu agricultural knowledge to prevent hallucination.
**Options:**
1. Pure LLM prompting (no retrieval).
2. RAG with in-process vector store.
3. RAG with managed vector DB (ChromaDB Cloud) + external embeddings (Cohere) — chosen.
**Chosen:** LLM = Gemini 2.5 Flash (`ChatGoogleGenerativeAI`); embeddings = Cohere `embed-english-v3.0` (1024 dims); vector DB = ChromaDB Cloud (`farming-documents`). Ingestion from AWS S3 CSVs.
**Reason:** Managed services minimize ops; Gemini is strong at multilingual text; Cohere embeddings are compatible and cheap; S3 already held the datasets.
**Tradeoffs:** Vendor coupling (Cohere + ChromaDB + Gemini); embedding model must stay in sync between ingestion and query; manual, non-idempotent ingestion; no district/crop filters at query time. Planned: scheduled versioned ingestion, metadata filtering, hybrid retrieval, eval harness (see 09_AI_Architecture).

## ADR-004 — MongoDB Atlas + Mongoose as primary persistence
- **Status:** ACCEPTED · **Date:** 2025-10-23

**Problem:** Persist users, chat sessions, queries, and district context.
**Options:** MongoDB Atlas (chosen) · PostgreSQL · Firebase Firestore.
**Chosen:** MongoDB Atlas, Mongoose ODM, database `farmingDB`.
**Reason:** Fast to iterate on schema (capstone speed), JSON documents fit chat history naturally, free-tier Atlas is cost-effective.
**Tradeoffs:** Unbounded embedded `messages` array risk (16MB doc limit, load cost) — normalization planned (F-28); relational integrity requires app discipline. See 07_Database_Design.

## ADR-005 — Chat history as embedded array (current) → normalized messages (planned)
- **Status:** ACCEPTED (will be superseded) · **Date:** 2025-10-28

**Problem:** Store conversation history per session and feed last-6 messages to the model.
**Chosen (current):** `ChatSession.messages` embedded subdocuments; `slice(-6)` for context.
**Reason:** Simplest possible model; single query for a session; good for prototype.
**Tradeoffs:** Document grows unboundedly; every read loads all messages; no message-level ids. **Planned:** separate `messages` collection with pagination and stable ids (F-28) — revisit ADR.

## ADR-006 — Speech-to-text via browser Web Speech API (no server STT)
- **Status:** ACCEPTED · **Date:** 2025-10-28

**Problem:** Enable voice input cheaply.
**Options:** Server-side STT route (Google Speech) · client-side Web Speech API (chosen) · Twilio (for WhatsApp later).
**Chosen:** Client-side `react-hook-speech-to-text` (browser Web Speech API), Tamil + English.
**Reason:** Zero backend cost/latency, no new key, good-enough accuracy for the pilot.
**Tradeoffs:** Quality varies by browser/OS; Tamil coverage inconsistent on some devices; no recording storage. Revisit if pilot feedback demands server STT (tracked F-44 REJECTED today).

## ADR-007 — Weather via Open-Meteo direct from frontend (current) → backend proxy (planned)
- **Status:** ACCEPTED (will be superseded) · **Date:** 2025-10-28

**Problem:** Provide farmer-friendly current weather + forecast.
**Chosen (current):** Frontend geo-location → nearest of 38 TN districts → Open-Meteo (keyless) → formatted cards. Demo mode outside TN.
**Reason:** Instant value with no backend work or API key; weather on the login screen.
**Tradeoffs:** **The AI never receives weather context** — the product's "weather-informed" claim is currently unmet; duplicates logic client-side; no caching. **Planned:** backend weather proxy with district cache feeding the AI prompt (F-20, E2-S1) — supersede this ADR on completion.

## ADR-008 — Two repositories, backend = Product Repository
- **Status:** ACCEPTED · **Date:** 2025-10-29

**Problem:** Organize backend and frontend code.
**Options:** Monorepo (chosen initially as two folders) · separate repos (chosen).
**Chosen:** Two separate Git repos: `tn-farming-assistant` (backend) and `tn-farming-assistant-frontend` (*note 2026-10-17:* the GitHub repositories are named `VivasayiAI` and `VivasayiAI-Frontend`). Backend is designated the **Product Repository** and now owns all documentation (`docs/`).
**Reason:** Independent deploy cadence (backend deploys to Lambda; frontend static), clean CI boundaries, docs co-located with the code that defines the contracts.
**Tradeoffs:** Cross-repo changes (e.g., API change) need coordinated PRs; the docs hub must be kept in sync with frontend reality (status labels help).

## ADR-009 — `docs/` as the single source of truth inside the backend repo
- **Status:** ACCEPTED · **Date:** 2026-08-07

**Problem:** Product knowledge was scattered (READMEs, comments, chat history) and would be lost to a growing team.
**Options:** External wiki/Notion · `docs/` in the Product Repository (chosen).
**Chosen:** Structured `docs/` (product, architecture, engineering, business, planning, decisions) versioned with code, index in `docs/README.md`.
**Reason:** Versioned with the code it describes; PR-able; no external tool dependency; investor/new-hire onboarding artifact.
**Tradeoffs:** Docs can drift from code — mitigated by maintenance rules (hub README) and review checklist (12_Technical_Guidelines §11).

## ADR-010 — Image analysis deferred (UI-only today), Gemini Vision planned
- **Status:** ACCEPTED (will be superseded) · **Date:** 2026-01-05

**Problem:** Allow farmers to show crop problems by photo.
**Chosen (current):** Frontend image picker + preview only; image is **not sent** to backend.
**Reason:** Shipped the UI affordance within capstone scope; backend vision pipeline was out of the demo budget.
**Tradeoffs:** The feature "appears" to exist but does nothing — a demo-integrity risk (documented in 02/04). **Planned:** upload → downscale → Gemini Vision → structured diagnosis (F-22, EPIC 3).

## ADR-011 — Manual knowledge ingestion (script), scheduled versioned ingestion planned
- **Status:** ACCEPTED (will be superseded) · **Date:** 2025-10-29

> **Status note (2026-10-17).** Superseded in practice: the backend has a vitest suite (`npm test`; 81 test files in `tests/`) and CI (`.github/workflows/deploy-lambda.yml`) runs `npx vitest run` before the deploy job, which runs only on pushes to `main`. The 2026-10 acceptance run counted 1,133 backend, 726 frontend and 90 Playwright tests, all passing (`test-results/acceptance/REPORT-20261016T205016Z-6dbe6b8.md`); see [13_Testing_Strategy](../engineering/13_Testing_Strategy.md). The frontend has no CI.

**Problem:** Move S3 CSV datasets into ChromaDB.
**Chosen (current):** One-off `src/rag/ingest.js` run by hand; CSV → 1000/200-char chunks → Cohere → ChromaDB; chunk IDs include `Date.now()` (non-deterministic).
**Reason:** Fastest path to a working demo; no scheduler needed.
**Tradeoffs:** Stale/duplicated knowledge on re-run; no versioning/rollback; no scheduling. Planned: deterministic ids, idempotent upserts, scheduled job, versioned knowledge packs (09_AI_Architecture §3).

## ADR-012 — No automated tests (current), eval-first test strategy planned
- **Status:** ACCEPTED (will be superseded) · **Date:** 2025-10-29

**Problem:** Speed of capstone delivery vs. quality.
**Chosen (current):** No tests; `npm test` is a stub.
**Reason:** Prototype velocity; manual QA of the demo.
**Tradeoffs:** Regression risk; AI quality unmeasured; security issues unchecked (SEC-01/02 shipped). Planned: unit + integration + **AI golden-set eval** + CI gates (13_Testing_Strategy, EPIC 5).

## ADR-013 — (PROPOSED) Backend-issued session tokens with verified identity
- **Status:** PROPOSED · **Date:** 2026-08-07 · **Deciders:** Founding team (Phase 1)

> **Status note (2026-10-17).** Option 2 is implemented: `POST /auth/google` (`src/routes/auth.js:9`) verifies the Cognito token once and returns backend-issued HS256 access and refresh tokens (`src/services/auth.service.js:90-92`, `src/utils/token.js`); `requireAuth` (`src/middlewares/auth.js`, mounted in `app.js`) verifies the access token on every request. A refresh token is issued, but `src/routes/auth.js` has no refresh route.

**Problem:** Replace email-claim authorization and unverified JWT decoding (SEC-01/02).
**Options:**
1. Verify Cognito tokens fully on every request (signature+issuer+aud+exp) and use `cognitoSub` as the userId.
2. Verify once at login, then issue our own signed short-lived JWT + refresh (chosen direction).
3. Server-side sessions (opaque tokens in a store).
**Chosen (direction):** Option 2 — backend verifies Cognito token at `/auth/google`, creates/updates `User` with `cognitoSub`, returns a short-lived session JWT; `requireAuth` middleware verifies it; refresh endpoint issues new tokens; identity derives from token on every request.
**Reason:** Decouples backend from Cognito on each call; enables logout revocation; stable immutable identity.
**Tradeoffs:** More moving parts (refresh lifecycle, token revocation store); frontend must migrate away from `localStorage` id_token. Enables all security fixes in 15_Security §10.

## ADR-014 — Context Engine (context before generation)
- **Status:** ACCEPTED (implementation: Phase 1 first slice, Phase 2 full) · **Date:** 2026-08-07 · **Deciders:** Founding team

**Problem:** Answers today are generated from conversation memory + RAG chunks only. The system prompt declares weather/district/soil/crop context via `{{...}}` placeholders that nothing substitutes, so the product's core promise — "the platform knows your district + weather + farm without asking" — is unmet. Farmers are forced to repeat their situation, violating APP-02/APP-03.

**Options:**
1. Ask the farmer for all context manually at onboarding (profile form, district/crop pickers).
2. Continue model-direct prompting with RAG only (status quo).
3. **Context Engine:** an orchestration layer that automatically assembles nine domains — Farm Profile, Farm Location, GPS, Weather, Soil Type, Season, Crop History, Government Advisories, Agricultural Knowledge — into one context snapshot *before* every LLM invocation, degrading missing domains to explicit `"unknown"` flags rather than silently omitting them.

**Chosen:** Option 3 — the Context Engine (F-20 first slice in Phase 1; full nine-domain engine F-46 completes in Phase 2).

**Reason:** Satisfies APP-02 (zero-question: never ask what the platform can obtain/infer/remember/fetch) and APP-03 (context before generation). Removes the dead `{{...}}` placeholders (F-20). Makes the assembled context a first-class, stored, auditable artifact (`contextsnapshots`, see 07_Database_Design §7) for traceability and AI evaluation (APP-12).

**Tradeoffs:** More moving parts — per-domain resolvers, caching (weather/soil), snapshot storage, and prompt-builder integration. Upstream failures (GPS denied, advisory API down) must degrade gracefully with `"unknown"` flags and never block the answer. Holding more data increases privacy obligations (APP-10). Reference data (38 TN districts: lat/lon/soil/crops) must move server-side (E2-S2). Related: ADR-007 (superseded by the backend weather proxy), ADR-015 (Model Adapter hosts the prompt/context contract).

## ADR-015 — Model Adapter (provider-agnostic AI)
- **Status:** ACCEPTED (implementation: Phase 1) · **Date:** 2026-08-07 · **Deciders:** Founding team

**Problem:** Business logic calls Gemini directly through the vendor SDK (`ChatGoogleGenerativeAI`). The provider is not replaceable without refactoring every call site, cost/quality optimization is blocked, and product intelligence is coupled to a single vendor — contradicting APP-05 and the constitution's "intelligence belongs to Vivasayi AI, not to any single LLM provider."

**Options:**
1. Vendor SDK direct (status quo).
2. Hard fork on provider switch — rewrite all call sites per provider.
3. **Model Adapter:** a thin provider-abstraction layer exposing a uniform contract (`ask`, `stream`, `vision`, `embed`); providers selected by `MODEL_PROVIDER` config; adapters isolated from business logic.

**Chosen:** Option 3 — the Model Adapter (F-45, Phase 1).

**Reason:** Swapping Gemini → Llama/Qwen/Mistral/self-hosted becomes a config change with zero service-layer code changes (APP-05). Enables measured provider switching — every swap must pass the same AI eval gates (APP-12, 13_Testing_Strategy §4). Keeps embeddings swappable too (Cohere today). Protects the data moat: the knowledge base, prompts, and context remain owned by Vivasayi AI.

**Tradeoffs:** Abstraction cost — the contract must be designed and enforced (no vendor SDK imports in services, see 12_Technical_Guidelines §2b); each new provider needs an adapter plus provider-parity eval coverage; latency/feature parity must be verified per provider. The Gemini choice from ADR-003 remains but becomes the default adapter config, not the only option.

## ADR-016 — Farm Memory (long-term farm intelligence)
- **Status:** ACCEPTED (implementation: Phase 2) · **Date:** 2026-08-07 · **Deciders:** Founding team

**Problem:** Memory is session-only (last 6 messages). When a session ends, the farmer's farm context is lost; the farmer must restate their situation every time; and one-off answers do not compound into better advice. APP-04 is unmet.

**Options:**
1. No cross-session memory (status quo).
2. Client-side/local memory on the device only.
3. **Farm Memory:** a persistent, structured store of the farm — profile, plots, crop history, past decisions, outcomes, follow-ups — in MongoDB, surfaced into every conversation across sessions, seasons, and channels.

**Chosen:** Option 3 — Farm Memory (F-47, Phase 2).

**Reason:** Turns one-off answers into compounding intelligence and the data moat; enables zero-question re-entry across seasons (APP-02/04); a follow-up after two months is answered in the context of last season's decisions. Consistent with the decision-platform identity (APP-01).

**Tradeoffs:** Holds substantially more PII (crops, plots, decisions, outcomes) — requires the consent/minimization/retention framework (APP-10, SEC-13, DPDP readiness in 15_Security §6). Memory must be editable and correctable by the farmer. Depends on the farm profile (F-21) and is surfaced through the Context Engine (F-46). Related: ADR-014.

## ADR-017 — AI Diagnosis Pipeline (image + context fusion)
- **Status:** ACCEPTED (implementation: Phase 1) · **Date:** 2026-08-07 · **Deciders:** Founding team

**Problem:** Images can be selected and previewed in the UI but are dropped before the API call; the backend has no image endpoint; the "show us your crop" promise is unmet. Analyzing an image in isolation risks misdiagnosis — a photo of a leaf cannot be interpreted without weather, soil, crop, and location context (APP-07).

**Options:**
1. Vision-only diagnosis (image → model → answer) with no assembled context.
2. Generic chat-image passthrough (image treated as an unattached attachment in the chat flow).
3. **AI diagnosis pipeline:** upload → resize/validate → vision analysis **fused with the Context Engine snapshot** (weather, soil, crop, location, season) → structured diagnosis card (cause → treatment → safety → escalation) rendered in the UI and stored with the message.

**Chosen:** Option 3 — the AI diagnosis pipeline (F-22, Phase 1).

**Reason:** Context fusion prevents isolated-image misdiagnosis (APP-07); the structured card is more actionable than prose (APP-01); the escalation branch enables human-in-the-loop for high-stakes cases (APP-13); images enter a diagnosis pipeline, not a photo viewer.

**Tradeoffs:** More pipeline stages — storage/signed URLs (E3-S1), downscale/validation, vision via the Model Adapter, context fusion, card rendering (E3-S4). Diagnosis quality depends on Context Engine maturity (F-46) and AI eval coverage. Images may contain faces/locations — requires upload consent and retention policy (APP-10). Related: ADR-014, ADR-015.

---

## ADR-018 — Ownership scoping by cognitoSub (SEC-02 remediation)
- **Status:** ACCEPTED (implementation: E1-S5, D-35 Option 1) · **Date:** 2026-08-30 · **Deciders:** Founding team + Product Owner

**Problem:** SEC-02 (OWASP A01 Broken Access Control) — identity and resource ownership were keyed by a **client-supplied `userEmail`** in request bodies/query/path. Any authenticated user could read/list/modify/delete another user's chat sessions and farm profile by supplying that user's email (IDOR).

**Options (D-35):**
1. **`requireAuth` + ownership scoping** — `{ _id, user: req.user.id }` everywhere; foreign resources return **404**; identity from token only; reserved `role` field for future admin, no role logic in Phase 1.
2. Option 1 + roles (admin).
3. Fine-grained policy engine (ABAC).

**Chosen:** Option 1. Ownership is derived **only from the verified session token** (`req.user.id` = the stable, immutable `cognitoSub` from ADR-013); every chat-session/profile query/update/delete is scoped by `cognitoSub`; foreign/unowned resources return **404** (not 403, to avoid resource-existence disclosure). A reserved `role` claim exists on the user context but is unused in Phase 1.

**Reason:** Fixes SEC-02 with minimal code; `cognitoSub` is non-spoofable (unlike email); 404-for-foreign matches 12_Technical_Guidelines §5 and avoids existence disclosure; no admin surface exists until Phase 3+ so no role logic is wired yet.

**Data/legacy:** `chatsessions` and `profiles` gain a `cognitoSub` ownership key (indexed; unique+sparse on profiles for 1:1). `userEmail` is **retained as a display/legacy dual-key** (set server-side only). Existing email-keyed rows are **backfilled** from the `users` collection (`User.email → User.cognitoSub`) via `scripts/backfillOwnership.js` (idempotent; per 07_Database_Design §8 migration note); rows with no known user mapping are re-keyed on the user's next login.

**Tradeoffs:** Breaking API contract — client-supplied `userEmail` is removed from `/chat`, `/chatsessions/*`, `/profile/*` (identity from token only); legacy pre-backfill rows are unscoped until backfill/login. Related: ADR-013 (cognitoSub identity), D-34 (token transport), SEC-02.

---

## ADR-019 — AI-Driven Agricultural Loss / Affected-Area Claim Verification
- **Status:** ACCEPTED (Domain & MVP scope; implementation Phase 1) · **Date:** 2026-09-20 · **Deciders:** Founding team + Product Owner

> **Status note (2026-10-17).** The Phase 5 and Phase 6 notes below say `partially_verified` and `duplicate_area` are never emitted. That is no longer true: since E9-S9 the engine's overlap check emits `duplicate_area` for an overlap with the farmer's own verified claim and `partially_verified` for a partial overlap (`src/services/claimVerificationEngine.service.js:23,43,416-430`). The ten states are still frozen; ADR-022 added none. The default policy is now `v1.1-safe-ai` (ADR-022).

**Problem:** The product must verify farmer-reported agricultural loss / affected-area claims (e.g., crop loss from weather/insects) with trust, determinism, and no human bottleneck, while keeping AI exactly inside — not beyond — its safe boundary. Ten decision points (P1–P10 below) were mandated and are frozen for Phase 1 scope.

### Approved decisions (P1–P10)

**P1 — Parcels & claim binding.**
FarmProfile supports **multiple parcels**; every claim binds to **exactly one `parcelId`**. Geometry is farmer-drawn on the parcel; the system **never fabricates geometry** (no district-centroid polygons, no GPS-derived shapes). Claims without a configured parcel are **not** permitted.

**P2 — Claim window.**
Claimable loss window = **30 days** default before submission, configurable (`CLAIM_WINDOW_DAYS`). The window is **backend-authoritative** — clients never compute eligibility. Future-dated event dates are rejected.

**P3 — Weather as supporting evidence only.**
Weather (Open-Meteo) is gathered as **supporting context** for the claim record. There are **no hard weather thresholds** (e.g., "rain ≥ 50 mm ⇒ reject") in Phase 1; the **absence of weather data must never cause a rejection** (it may only reduce confidence). Any future thresholds are added as **configurable** rules, never hardcoded, and require a new ADR.

**P4 — No AI-derived acreage.**
AI is **prohibited** from estimating area, remaining/approved area, or compensation. Area comes **only** from backend geometric computation on the authoritative parcel/claim polygon (Turf.js / geojson-area). Insufficient evidence ⇒ `MORE_EVIDENCE_REQUIRED`, never an AI guess.

**P5 — Overlap policy.**
Overlapping-claims detection uses a **configurable geometric tolerance/epsilon** (contract-style, avoiding floating-point false positives). Outcomes are distinguished: **(a) no overlap**, **(b) overlaps a verified claim**, **(c) overlaps a draft/in-flight claim** — each maps to a different verification result.

**P6 — Resubmission.**
Resubmission is allowed **only from `MORE_EVIDENCE_REQUIRED`** → `submitted` → `processing`. Limits/cooldowns are **configurable**. Terminal states (`verified`, `rejected`, `out_of_limit`, `duplicate_area`, `withdrawn`) cannot be resubmitted.

**P7 — Admin is exception-only.**
Normal verification is **fully automated** (geometry + AI evidence + deterministic rules). Admin review is a deferred, **exception-only** UI (Phase 10 backlog); admin identity reuses existing `requireRole('admin')`.

**P8 — Maps: free stack.**
Browser maps = **MapLibre GL + free OSM tiles** (no Google Maps / Mapbox). Tile source is **isolated in config** for future swapping. No map in Phase 1 (claim UI is Phase 1; map drawing is subsequent within the claim epic).

**P9 — Evidence = images only (MVP).**
Only raster images (JPEG/PNG/WEBP) in the MVP. No PDF/OCR/scan parsing. Evidence upload reuses the **existing private S3 presigned pipeline** (owner-scoped keys, EXIF stripped).

**P10 — No auto-created parcels.**
Parcels are **never auto-created** from survey/district data. Legacy users must **configure a parcel before claiming**; migration is **additive** (new fields/collections only; nothing removed).

### Frozen boundaries (must not be overridden)

- **AI may output:** `cropDetected`, `damageDetected`, `damageType`, `severity`, `visibleAffectedPortion`, `confidence`, `uncertain`, `inconsistencies`, `observations`, `imageQuality`.
- **AI must NOT output:** `acreage`, `polygon`, `parcel boundary`, `remaining/approved area`, `compensation`, `final status`.
- **Claim states (frozen):** `draft`, `submitted`, `processing`, `verified`, `partially_verified`, `more_evidence_required`, `rejected`, `out_of_limit`, `duplicate_area`, `withdrawn`.
- **Evidence mutation allowed only in:** `draft | submitted | more_evidence_required`.
- **Idempotency:** claim creation/submission requires a DB-enforced unique `idempotencyKey`.
- **Frontend modules (frozen for later phases):** `api/claims.ts`, `api/types/claim.ts`, `components/ClaimWizard.tsx`, `ClaimMapDraw.tsx`, `ClaimStatusCard.tsx`, `ClaimEvidenceGallery.tsx`, `src/services/mapDraw.ts`, `claimFlow.ts`, `i18n/claim.ts`, `pages/ClaimsPage.tsx` — the claim feature is part of the product UI, not the chatbot.

**Options considered:**
1. Manual/paper-based loss assessment with human inspectors only.
2. Pure ML "AI approves/rejects + AI computes acreage" end-to-end.
3. **Hybrid deterministic pipeline (chosen):** backend-authoritative geometry + AI structured observation (bounded) + deterministic rule engine + configurable policies + append-only audit.

**Chosen:** Option 3 — the Claim Verification Engine (see 06_System_Architecture §9, 07_Database_Design collections `lossclaims`/`claimevidence`/`claimassessment`/`claimaudit`, 08_API_Documentation item 10).

**Reason:** Deterministic geometry + rules give **auditable, explainable, court-defensible** outcomes (no black-box acreage); the bounded AI observation adds scalable damage evidence without delegating money/staking decisions to a model; all policy knobs are config vars, not code; idempotency + audit protect against double-claims and fraud.

**Tradeoffs:** Requires a **parcel foundation** first (no claims until geometry exists — P10); legitimate unverified claims may be flagged for more evidence (P4) with a slower path; maps (P8) are free-tier which trades polish for zero cost; admin override is deliberately deferred (P7), so edge cases wait on the Phase-10 UI. Related: ADR-017 (vision pipeline reused for claim evidence), ADR-013/018 (ownership by `cognitoSub`), SEC-14…18 (07_Database_Design + 15_Security).

### Phase 2 implementation note (E9-S2, ADR-019)

Implemented additive (07_Database_Design §14 rule 1 — nothing removed, no existing collection altered): new `lossclaims` / `claimevidence` / `claimassessment` (structure only, never written) / `claimaudit` collections with the documented indexes (incl. owner-scoped compound-sparse unique `{ cognitoSub, idempotencyKey }` and the partial unique verified-claims guard). `claimState.service.js` is the single source of truth for the 10-state machine; only `draft → submitted` exists as a farmer submit path (no simulated processing), with `withdrawn`/`resubmitted` transitions and configurable P6 limits that are already enforced. Explicitly deferred per the frozen boundaries: AI/weather correlation, pHash dedup, overlap/remaining-eligibility (P5), `POST /claims/calculate-area`, admin endpoints (P7), and any draft-`PATCH` endpoint (the finalized 08 §10 contract defines none). 58-scenario integration suite + 9 state-machine unit tests pass alongside the Phase 1 suite (108 tests).

### Phase 3 implementation note (claim evidence + assessment foundation, ADR-019)

No new decision: Phase 3 hardened the Phase 2 evidence layer **additively on the same frozen rules**, with no new public contract. Additions: (1) every evidence mutation (`presign` / `complete` / `delete`) now appends an append-only `ClaimAudit` row (`evidence_presigned` / `evidence_completed` / `evidence_deleted`, actor `farmer`, `requestId`); (2) `complete` is atomic + idempotent via a status CAS (`pending → processing`) — one record per upload, repeated completes return stored metadata, a missing S3 object keeps the record retryable; (3) a 17-scenario hardening suite (`tests/claims.evidence.test.js`) proving the IDOR/ownership/validation/state/rate-limit/idempotency guarantees on the unchanged contract. Boundary restated and enforced: no AI/vision/weather/RAG, no pHash/fraud scoring, no `claimassessment` writes, no acreage from images (P4), and submit remains **explicitly evidence-optional** per the finalized 08 §10 contract (a client `evidenceUploaded` flag is never trusted — evidence status is server-derived from persisted `ClaimEvidence` rows). Full suite: **125 tests** — 10 parcel geometry + 31 parcel API + 9 state machine + 58 claims API + 17 evidence hardening.

### Phase 4 implementation note (AI evidence assessment, ADR-019)

No new decision: Phase 4 implemented the **E9-S4 AI evidence assessment** slice additively on the frozen **P4 decisions** with no new public contract (internal service only per §18). Highlights: (1) a dedicated claim-loss vision prompt + normalizer (`src/ai/ClaimLossVisionTemplates.js`, `src/services/claimVision.service.js`) that reuses the existing shared Gemini adapter (`chat.service.js` model) — no second client/secrets; (2) `src/services/claimAssessment.service.js` writes `claimassessment` rows scoped to the claim/owner and to usable (`stored`) evidence, with a unique-row **status CAS slot (`acquireProcessingSlot` → `{ assessment, proceed }`)**: an in-flight or completed-for-same-`evidenceVersion` assessment is returned as-is (never duplicated), changed evidence re-assesses on a new version boundary, failures persist as retryable `failed` (`stage: storage|provider`, sanitized); (3) persistence is bounded by a server-side scrub to the **frozen per-image contract** — acreage/polygon/compensation/approval/status output is structurally impossible to store; no severity→acreage conversion exists (P4); (4) guardrail pages added to 15_Security §5; (5) audit `ai_completed` / `assessment_failed` (actor `engine`). The decision fields (`approvedGeometry`, `approvedAreaAcres`, `state`, `reason`, `decidedAt`, `decidedBy`, `adminNote`, `weatherCorrelation`, `rules`) remain `null` — final verification is E9-S5. **Regressions fixed during Phase 4:** a real concurrency defect found by the P4-24 test (in-flight reuse previously let the second caller re-run the pipeline). Full suite: **166 tests** — 10 parcel geometry + 31 parcel API + 9 state machine + 58 claims API + 17 evidence + 13 vision + 28 assessment.

### Phase 5 implementation note (Deterministic Verification, E9-S5 / ADR-019)

Implemented the **E9-S5 deterministic verification engine** additively on the frozen P1–P10 decisions with **no new public contract** (internal service only per §18; no controller/route changes). Components added:

- **Pure engine** `src/services/claimVerificationEngine.service.js`: `evaluateClaimVerification({ claim, assessment, overlap, weatherCorrelation, evidenceCount, now })` → `{ outcome, reason, reasons[], rules, approvedGeometry, approvedAreaAcres, overlapUnchecked, engineVersion }`. Pure function, no DB/Express/Gemini/S3/network. `now` injectable (only time source). Rules evaluated in strict precedence: (1) timelinessCheck (P2) → rejected, (2) eventTypeCheck (frozen vocab) → rejected, (3) areaCheck (server-derived; P4) → out_of_limit, (4) overlapCheck (P5) → duplicate_area / more_evidence_required / unchecked (passes with flag), (5) weatherCheck (P3 supporting-only) → always passed, (6) aiCheck (P4) → confident no-damage → rejected; any insufficiency → more_evidence_required; else verified. `approvedGeometry`/`approvedAreaAcres` only on `verified`. AI acres/polygon/compensation/approval are structurally ignored (guardrails P5-16, P5-48, P5-49, P5-51). Crop consistency is informational only. `partially_verified` never emitted.

- **Orchestration** `src/services/claimVerification.service.js`: `verifyClaim({ claimId, cognitoSub, requestId })`. Ownership-scoped (404 for foreign). DECIDED_STATES (including `more_evidence_required`) → idempotent reuse of persisted decision. Withdrawn/draft → 409. Processing (in-flight) → `inProgress:true`. Submitted path: evidence/assessment gate → missing/stale/failed assessment with stored evidence = 500 internal (retryable; `verification_failed` audit + `verification` failed stage `assessment`). CAS `submitted → processing` (applyTransition; frozen machine now allows `submitted → processing`). Engine evaluation. Persist decision to `claimassessment` (create if no evidence row; unique claimId, 11000 fallback). CAS `processing → <outcome>`. `ClaimAudit` rows: `verification_started` (submitted→processing) + decision action (processing→outcome), actor `"engine"`, `fromState`/`toState`, `requestId`, metadata `{evidenceVersion, imageCount, overlapEvaluated:false, engineVersion}`. Best-effort rollback on failure (`processing → submitted` + `verification_failed` audit).

- **Model additive**: `src/models/ClaimAssessment.js` — added `verification` subdocument (`status: pending|verifying|completed|failed`, `version`, `startedAt`, `completedAt`, `failedAt`, `error:{stage,message}`). Decision fields now written by the engine.

- **Export**: `src/services/claimAssessment.service.js` — `computeEvidenceVersion` exported (was internal).

- **Tests**: 51 unit engine scenarios (`tests/claim.verificationEngine.test.js`, P5-E01..E51) + 28 integration scenarios (`tests/claim.verification.test.js`, P5-01..P5-28) covering ownership/preconditions, no-evidence mer, assessment gate (retryable internal failures), happy verified, idempotent re-verify, in-flight safety, deterministic decisions (rejected, mer, out_of_limit), resubmission loop, gate-retry, AI guardrails (leaky AI ignored, AI acreage can't rescue, weather absence never blocks, overlap unchecked, partially_verified never emitted, extra args ignored, audit append-only + hygiene, eventType `other` no damage-type compare), claim detail additive.

- **State machine amendment**: The frozen machine's own header documents `draft → submitted → processing → verified` and `more_evidence_required → (resubmitted →) processing` but the `ALLOWED` table omitted `submitted → processing`. Added the minimal inbound edge (`submitted: ["processing", "withdrawn"]`) in `claimState.service.js` and updated the corresponding assertion in `tests/claimState.test.js` (`["processing", "withdrawn"]`) — this completes the machine's declared flow, enabling verification to legally advance claims.

**No new decisions**: all rules/configs are existing frozen knobs (`CLAIM_WINDOW_DAYS`, `CLAIM_AREA_OVERAGE_FRACTION`, `CLAIM_OVERLAP_TOLERANCE_M`, frozen vocabularies, P1–P10). No new secrets, models, endpoints, frontend, admin, compensation, pHash/fraud, or weather integration. The public API surface is unchanged — `GET /claims/:id` now returns the decided assessment additively.

### Phase 6 implementation note (Verification API & Lifecycle Integration, E9-S6 integration slice / ADR-019)

Phase 6 exposes the frozen E9-S5 engine through **one thin public endpoint** `POST /claims/:claimId/verify` — a deliberate boundary decision:

- **Endpoint shape (matches existing conventions, no new contract areas):** mounted after `requireAuth` in `app.js`, carries `claimLimiter` + zod `claimParams` param validation, and defines **no request-body schema**. The controller (`src/controllers/claim.controller.js` `verifyClaim`) forwards exactly `{ claimId, cognitoSub: req.user.id, requestId: req.requestId ?? null }` and responds `ApiResponse.success(res, message, { verification })` where `verification` is the persisted `serializeDecision` output. Any client-supplied result/state/area/AI payload is structurally ignored — the server loads the authoritative claim/evidence/assessment.
- **One boundary decision documented here (not a rule change):** the Phase 5 service header previously said "internal service, NO public endpoint". Existing §18 rationale (no public exposure while the engine was unproven) is superseded by this integration slice: the engine's idempotency, CAS, and audit semantics are already battle-tested by Phase 5, so exposing the same guarded orchestration (unchanged passed-through call) is additive and reversible (rollback = drop the route/controller). The pure deterministic rules themselves were **not modified**.
- **Lifecycle/invariants preserved:** state machine untouched (`submitted → processing` remains the only inbound to `processing`); terminal claims (`verified | rejected | out_of_limit | duplicate_area | more_evidence_required | withdrawn`) can never be re-processed; idempotent decision reuse; atomic CAS under concurrency (one decision, one audit pair); retryable gate failures stay retryable (never a silent rejection); `partially_verified` and `duplicate_area` remain never-emitted (overlap unchecked, E9-S6); no compensation/admin/fraud/frontend/weather added.
- **Tests:** new `tests/claim.verify.api.test.js` — 40 API scenarios (P6-01..P6-40: authorization, request validation + client-tampering guardrails, lifecycle incl. frozen never-emitted outcomes, idempotency, concurrency/CAS, persistence, audit, security). Full suite: **285 tests, all passing** (245 + 40). Docs updated: 08 (§10), 15 (§5), 17, and this changelog.

## ADR-020 — Component-based claim verification and policy versioning

**Status:** implemented and tested; **proposed by engineering, not yet approved by the product owner.** The default policy `v1-legacy` reproduces every historical decision exactly, so nothing changes until `CLAIM_VERIFICATION_POLICY=v2-components` is set.

> **Status note (2026-10-17).** The default is no longer `v1-legacy`: since 16 October 2026 it is `v1.1-safe-ai` (`src/config/env.js:33`, ADR-022). `v1-legacy` and `v2-components` are unchanged (same hashes) and selectable with `CLAIM_VERIFICATION_POLICY`; `v2-components` still needs owner sign-off.

**Context.** The deterministic engine (ADR-019) decided from the claim, the AI photograph assessment and the claimant's own spatial facts. Ownership documents, satellite imagery and weather were stored but could never affect a decision, and a claim could reach `verified` while an ownership review was still pending. Providers that failed (land records, satellite) and missing evidence were also indistinguishable from negative findings.

**Decision.**
- Every claim is described by ten **components**: parcel identity, claimant rights, land documents, geometry, crop, satellite, photos, weather, overlap and manual review. Each resolves to one of seven outcomes: `verified`, `failed`, `unverified`, `unavailable`, `inconclusive`, `pending`, `requires_review`. A provider failure is `unavailable`, missing evidence is `unverified`, and `failed` requires a positive finding that contradicts the claim.
- A **policy** (`src/config/verificationPolicy.js`) lists which components are required and how they are handled. Each decision stores the policy id and a content hash (which includes the environment rule knobs), the component outcomes, and snapshots of the evidence rows it used (id, status, last update, version).
- A **gate** runs after the frozen rules and can only make an approval more cautious. A required component that is `unverified` or `failed` asks the farmer for more evidence. One that is `pending`, `requires_review`, `unavailable` or `inconclusive` **holds** the claim.
- **No new claim states.** A held claim stays `submitted`, so no lock is held and the farmer can still withdraw. Its reason is recorded on the assessment, and the audit row is written only when the situation changes.
- The gate never produces a rejection. A failed required component maps to `more_evidence_required`. Rejection stays with the frozen rules and the admin override.
- AI-derived evidence (photographs, document reading) is never authoritative, and AI alone can never verify claimant rights. Under `v2-components` a confident AI "no damage" reading holds the claim for a reviewer instead of rejecting it.
- Overlap with **another farmer's** claim is a review signal only: it holds the claim, is never labelled a duplicate, and the other claim's identity is recorded only in the admin audit trail.
- Evidence is **append-only**: a new row is recorded when its inputs change, and a transient provider failure is retried as a new attempt. The newest row per claim and component is current.

**Consequences.** Satellite and weather stay optional, because satellite pre/post analysis is not yet live-validated. Claims decided before this ADR report `policyId: "legacy"` and no components. Requires the data migration `scripts/migrations/2026-10-verification-components.js`.

**Amends ADR-019.**
- **P3 (weather):** historical rainfall around the event is now retrieved (Open-Meteo), as supporting evidence only. It never rejects a claim, and any threshold would need its own ADR.
- **P5 / overlap:** overlap with other farmers' claims is detected and goes to review.
- **P9 (no OCR or scan parsing):** AI reading of land documents was introduced in Phase 15 without an ADR. It is accepted here only as advisory, non-authoritative evidence.
- **Phase 11 annex (OWNERSHIP and SATELLITE were non-operative):** they can now influence an outcome, but only through the gate, and only under a policy that requires them.

## ADR-021 — Verification execution on AWS Lambda

**Status:** implemented and tested; the scheduled worker is optional and needs an EventBridge rule that is not part of this repository.

> **Status note (2026-10-17).** ADR-022 adds `infra/verification-worker.yaml` (a scheduled Lambda with the EventBridge rule DISABLED), `npm run worker` and the recovery sweeps. The worker is **not deployed**; [WORKER_RUNBOOK.md](../engineering/WORKER_RUNBOOK.md) is the deployment procedure.

**Context.** Automated verification ran in a fire-and-forget promise after the HTTP response. Lambda freezes the container once the response is sent, so the work could silently never finish, and its "already running" guard was per-process memory. Running everything inside the request does not fit either: one AI assessment can take 25 s against API Gateway's 29 s limit.

**Decision.** Work is stored as durable job rows in MongoDB (`src/models/VerificationJob.js`). Submit only enqueues. Steps run when someone drains the queue: the verify call (bounded by `CLAIM_VERIFICATION_REQUEST_BUDGET_MS`, default 22 s), a status read (`CLAIM_VERIFICATION_DRAIN_ON_READ`, one step per read), or the scheduled `worker` handler.
- At most one **active** job per claim and step, enforced by a unique partial index.
- A job is claimed with one atomic update. A job whose lease expired (frozen or killed container) is claimed again.
- A step with less time budget left than it needs is put back untouched rather than half-run.
- Failures are retried with backoff. A job that exhausts its attempts opens a **manual review case** and never produces a decision.
- The engine step waits until the claim's other steps have finished.
- A claim held longer than `maxHoldHours` is escalated to a review case. It is never decided automatically.
- A resolved ownership review or review case queues a fresh engine run.

**Trade-offs.** A status `GET` has a side effect (it advances one step). It is owner-checked, rate-limited by its own bucket, and can be switched off. SQS or EventBridge can feed the same rows later without changing the data model.

## ADR-022 — Safe-AI policy, durable enqueue, scheduled worker and the farmer progress contract

**Status:** `[PROPOSED]` · 2026-10-16 · implemented and tested in the working tree, **not committed and not deployed**. The owner decisions D1, D2, D5, D7, D8 and D9 of the 2026-10 completion plan are binding; the points marked *owner confirmation* below are engineering's reading of them. Amends ADR-019, ADR-020 and ADR-021.

**Context.** Nothing processed a submitted claim unless a browser kept calling `POST /verify`: no worker was deployed and the enqueue at submit was fire-and-forget. A technical failure could become an adverse outcome (an AI-only "no damage" reading rejected under v1-legacy; malformed model output asked for more evidence). Satellite could delay a decision by three weeks. The farmer could not see real progress, and `GET /verification` leaked review cases and error codes.

**Decision.**
- **Policy `v1.1-safe-ai`** (D2), a new versioned definition beside the frozen v1-legacy and v2 ones (whose hashes, and so the replay of every stored decision, are unchanged):
  - an AI-only "no damage" reading holds the claim with one review case instead of rejecting it; a rejection for any other rule (window, event type, outside the parcel) stays a rejection;
  - a provider failure or unreadable model output makes the photo check `unavailable`: the queue retries it, and the engine holds instead of asking for more evidence;
  - the claim window is measured at the claim's **first** submission (`firstSubmittedAt`), because `submittedAt` is overwritten on resubmission and waiting must never turn into a late-claim rejection (*owner confirmation*: D1 says "submission");
  - the default switch to v1.1 is a separate step (plan A12). *Done on 2026-10-16:* `DEFAULT_CLAIM_VERIFICATION_POLICY = "v1.1-safe-ai"` (`src/config/env.js:33`).
- **Satellite never blocks or changes a decision under any policy** (D1). This is queue timing (`NON_BLOCKING_STEPS`), not a policy key, so no policy hash changes. Dead satellite and weather jobs open no review case.
- **Durable, idempotent enqueue** (D7): submit, resubmit and withdraw use compare-and-set on the expected state; the round's plan (`planKey r<submissionRound>`) is written inside the request; a failure is a 503 "saved, checks not scheduled" that a retry recovers. Late photos and documents get their own plan keys. Jobs carry `requestId` and `correlationId`; leases are owner-checked and renewed by a heartbeat; retries back off with jitter; dead transient failures are re-queued after 6 h (at most two rounds).
- **Worker** (D7): `drainDueJobs` runs due jobs, then four bounded sweeps: stuck `processing` claims, lost plans (a submitted claim with no engine job since its latest submission, after a 5-minute grace; keyed on that rather than the plan key so a legacy claim is never planned twice), dead-job recovery and stale holds. `runWorkerLoop` stops gracefully between jobs. `npm run worker` (`scripts/worker.js`: `--once`, `--requeue-dead [--dry-run]`) refuses any database that is not local unless `WORKER_ALLOW_REMOTE_DB=true`. The Lambda `worker` handler stops 10 s before its timeout and tags job logs with its `awsRequestId`. `infra/verification-worker.yaml` defines the scheduled Lambda with the EventBridge rule **DISABLED**; deployment follows `docs/engineering/WORKER_RUNBOOK.md`. CI is unchanged.
- **Farmer progress contract `progress-v1`**: `GET /claims/:id/progress` (and `data.progress` in `GET /verification`) built from persisted state only. Six stages, six overall statuses, a truthful satellite status that is never `passed` unless an analysis supports the loss, and real `nextCheckAt` values only. The vocabulary is one generated file, `docs/architecture/progress-contract-v1.json`; see `docs/architecture/PROGRESS_CONTRACT_v1.md`. The farmer's `persisted[]` rows drop review cases and internal fields.
- **Reviewer side** (D8, D9): an admin may override a **held** claim (compare-and-set on `submitted`, queued decision jobs cancelled); held claims appear in the queue (`?held=true`); `GET /admin/claims/:id/verification-diagnostics` (read-only) and `POST /admin/claims/:id/jobs/requeue` (recorded as `AdminAction` `jobs_requeued` + `ClaimAudit`).
- **`POST /claims/:id/verify`** checks ownership before running anything and decides only when no blocking step is queued or running ("in progress" otherwise). It stays for reviewers and older clients; the farmer UI stops calling it.
- **Rate limits** (D5): 15 claim writes and 60 evidence calls per user per hour by default (`RATE_LIMIT_DEFAULTS`); reads unchanged.

**Consequences.**
- Until the scheduled worker runs, production moves the queue only through polls (one step per poll; the default 20 s budget, `CLAIM_VERIFICATION_READ_DRAIN_BUDGET_MS`, always fits the 15 s the photo check needs, so a poll can take up to about 20 s; a step that does not fit is skipped and does not use up the poll) and `POST /verify`. The worker must ship with the frontend release that removes the verify button, and the runbook preflight must confirm `CLAIM_AUTOMATED_VERIFICATION_ENABLED` and `CLAIM_VERIFICATION_DRAIN_ON_READ` are true.
- Additive schema only (`LossClaim.firstSubmittedAt` / `submissionRound`, job lifecycle fields, `ClaimAssessment.slotLeaseUntil`, the `jobs_requeued` admin action) and no new claim states. `scripts/migrations/2026-10-verification-automation.js` backfills and reports; it is dry-run by default.
- More provider calls per difficult claim (up to 7 photo-check attempts plus recovery rounds) in exchange for never deciding against a farmer on a technical failure. A billed Gemini key (D6) is a prerequisite for production.
- A job that recovers leaves its earlier review case open (harmless under v1.1; under v2 it keeps the claim held until a reviewer closes it).

## ADR-023 — Table-aware RAG chunker and a local evaluation index (production untouched)

**Status:** `[PROPOSED]` · 2026-10-16 · implemented and unit-tested in the working tree, **not committed and not deployed**. Plan A10, owner decision D3. Production chat is unchanged.

**Context.** The 16 October retrieval study ([LIVE_RESULTS_2026-10-16.md](../research/evaluation/live/LIVE_RESULTS_2026-10-16.md)) found that the production collection `farming-documents` is almost entirely statistics tables, and that the old ingestion produced header-only chunks and chunks whose preamble named districts the rows did not contain. Re-ingesting production to try a fix would change live chat before anyone could measure the effect.

**Decision.**
- **Chunker `table-v1`** (`src/rag/ingestHelpers.js` `tableToChunks`, `CHUNKERS`): every chunk carries `File:`, `Table:` and `Columns:` lines and at least one data row; a header-only file gives no chunk; a district appears in a chunk only through one of its rows; long-format district groups stay together; ids are deterministic; metadata is scalar (district, crop, rows, chunker, file hash). The old chunker is kept as `legacy-e9b779d` for evaluation only.
- **Local index, never Chroma.** `npm run rag:build-local` (`src/rag/buildLocalIndex.js`) reads a fixed allow-list of 60 knowledge keys with `GetObject` / `HeadObject` only (`createReadOnlyS3` refuses any other command, bucket or key, and anything under `uploads/` or `claims/`), embeds with Cohere `search_document`, and writes `.rag-local/indexes/<tag>/` (gitignored; manifest, chunks, embeddings, `SHA256SUMS`; never overwritten). `src/rag/localIndex.js` searches it by exact squared L2, matching Chroma's default space.
- **Production writes are opt-in and guarded.** `npm run ingest` defaults to `--target=local`. `--target=chroma-cloud` needs `--collection=<name>` and `--confirm-production-write` and refuses to mix chunkers in one collection (`src/rag/ingest.js:16-24,63-70`). The production snapshot script reads only, behind `--allow-prod-read`.
- **Evaluation rule:** a local evaluator must first reproduce the frozen 16 October baseline (parity) before any after-numbers may be cited.

**Consequences.**
- Production chat still uses the original collection; re-ingestion with `table-v1` is an owner decision that has not been taken.
- The chunker is covered by unit tests (RC-1..RC-16, `tests/rag.chunker.unit.test.js`); audit B found no Chroma or S3 write call in the RAG and evaluation scripts other than the guarded ingest path.
- **The effect on retrieval is unmeasured.** The owner stopped the live evaluation on 2026-10-17 after both parity checks failed (a diagnostic showed the local search reproduces Chroma's ranking, so the frozen baseline itself could not be reproduced). No before/after result exists and the manuscript cites none ([STATUS_2026-10-17.md](../research/evaluation/live/rag/STATUS_2026-10-17.md)).

## ADR-024 — Hermetic e2e harness and dev-only seams (never reachable in production)

**Status:** `[PROPOSED]` · 2026-10-16 · implemented and tested in the working tree, **not committed and not deployed**. Plan A8, owner decision D4. (ADR-023, the local RAG index, is above.)

**Context.** The Playwright suite (D4) must drive the real product end to end — browser upload, queue, worker, decision, tracker — with no AWS, Gemini, Copernicus, Open-Meteo, Cohere or Chroma traffic, and must be able to inject provider faults (429, 503, timeout, malformed output) that the existing `IMAGE_AI_MODE=mock` short-circuits before the model call.

**Decision.**
- **Seams** (dev/test only): `IMAGE_STORAGE_MOCK_DIR` (file-backed mock bucket, so a separate worker process sees uploads); `DEV_STORAGE_RECEIVER` + `DEV_STORAGE_PUBLIC_BASE_URL` (`src/routes/devStorage.js`, an HMAC-SHA256-signed PUT/GET stand-in for S3 presigned URLs: method, key, content type and expiry are signed with `SESSION_JWT_SECRET`; only the presign key layouts; body capped at the upload limit; GET sends `Cross-Origin-Resource-Policy: cross-origin`); `WEATHER_MODE` / `WEATHER_MOCK_OUTCOME`; `SATELLITE_MODE` / `SATELLITE_MOCK_OUTCOME` (the REAL adapter runs against an in-process stand-in provider and is recorded through the normal `recordEvidenceRun`, labelled `cdse-sentinel-mock`, `metadata.simulated: true`). Outcome selectors and modes are read on every call.
- **Never in production.** `isDevStorageReceiverEnabled()` requires mock storage, `NODE_ENV` not production, no `AWS_LAMBDA_FUNCTION_NAME` and `DEV_STORAGE_RECEIVER=true`; `app.js` imports the receiver dynamically only then (otherwise `/__dev/storage` is a 404). `assertProductionSafety()` (`index.js` after `validateEnv`, `scripts/worker.js`) refuses to boot in production or on Lambda with any mock mode, the receiver or `IMAGE_STORAGE_MOCK_DIR` set.
- **Harness** `scripts/e2e/hermeticBackend.js` (`npm run e2e:backend`): loads the committed `scripts/e2e/e2e.env` before any import (and never `.env`), refuses production, Lambda, any live credential, a non-placeholder AI key or a non-loopback database; installs a loopback-only network guard that blocks and records every other connection and DNS query; runs mongodb-memory-server (or a loopback `--mongo=local`); keeps `IMAGE_AI_MODE=live` and replaces `model.generate` on the shared chat model with a fake Gemini that recognises the real prompt constants; runs the real worker inline or as a separate process (`--worker=process`, `node --import scripts/e2e/fakeGeminiPreload.js scripts/worker.js`). A separate token-protected control server (never mounted on the app) mints sessions, switches scenarios, pauses/kills the worker, inspects claims read-only, seeds claims through the API and serves map tiles and a geocoder stub. `scripts/e2e/scenarios.json` (S00–S16) holds the expected outcomes; the ones the pure engine decides are pinned by `tests/decisionConsistency.test.js`.

**Consequences.**
- No Cognito bypass and no `__e2e` code in the frontend source: sessions are injected by the Playwright fixtures.
- A production function that today has any mock mode set would now refuse to boot; the worker runbook preflight lists the keys to check.
- The harness is excluded from the Docker image (`.dockerignore`), and CI is unchanged.


- New decisions: create a new ADR entry, update this file, and link it from affected docs.
- Reversals: mark the old ADR `SUPERSEDED` and cite the new ADR.
- Reference ADRs in commits/PRs that implement them (e.g., `security: verified JWT (ADR-013)`).
