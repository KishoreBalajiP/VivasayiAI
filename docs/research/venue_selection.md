# Venue selection

**Checked:** 2026-10-16. Every fact below comes from the page linked beside it, fetched on that date. Where a page did not state something, this file says "not stated" rather than filling the gap from memory. Fees and deadlines change, so re-check them before submitting. **Nothing here predicts acceptance.**

## The evidence we would be submitting (constrains the choice)

- **Synthetic, deterministic benchmarks** (`evaluation/results/SUMMARY.md`):
  - Geometry: analytic ground truth, n = 300.
  - Fusion-gate rule conformance: 192 author-built scenarios. v1 photo-only policy: 10/190 invalid approvals. v2 gate: 0/190. v1.1-safe-ai (the default as of the change of 2026-10-16, ADR-022): 10/190, so it does not reduce invalid approvals, and 0/2 rejections on the AI reading alone (`evaluation/results/fusion_v1.1_2026-10-16.json`).
  - Chat follow-up decisions: scored against an author-written specification.
  - Name matching: 60 author-labelled pairs, tuned on the same set.
  - NDVI threshold simulation: no imagery.
- **Small live case studies** (`evaluation/live/`): Sentinel-2 L2A through the CDSE Statistical API for 3 Tamil Nadu events (Dec 2023 floods, Cyclone Michaung, Cyclone Fengal) plus 1 control, 12 areas in total. 9 completed analysis and 3 returned inconclusive. There are **no damage labels**. A provider connectivity check was also run.
- **Missing:** labelled claims, expert-rated chat answers, annotated land documents, a user study, and any field validation.

This is a **system-design and feasibility paper**, not a validated detector. Reviewers at any venue will see that.

## Candidates

### IEEE Access (journal, fully open access)

| Fact | Value | Source |
|---|---|---|
| Length | No page limit; authors "strongly recommend" under 20 pages. Over 20 pages gets editorial review and may be returned for shortening. Appendices and supplementary material are excluded. | https://ieeeaccess.ieee.org/authors/submission-guidelines/ |
| Template | A **required IEEE Access template**: "double column, single-spaced". "A Word or LaTex file and a PDF file are both required upon submission", and "the content on each file must match exactly". Files must not exceed 40 MB. "Short biographies are required for ALL authors", placed "directly within the article below the references section". The page says nothing about author photos; the template has a no-photo biography option. Page length: see the Length row (under 20 pages strongly recommended). Downloads: LaTeX https://ieeeaccess.ieee.org/wp-content/uploads/2026/05/ACCESS_latex_template_20260513-1-1.zip (class `ieeeaccess.cls`, checked inside the zip; vendored with its SHA-256 in `manuscript/vendor/SOURCE.md`) and Word https://ieeeaccess.ieee.org/wp-content/uploads/2025/08/Access-Template-2024.docx. Re-checked 2026-10-16. | https://ieeeaccess.ieee.org/authors/submission-guidelines/ |
| Article type | "Applied Research" articles "describe challenges and practical solutions"; "Quantitative results for validation of the approach are expected." | same |
| APC | **US$2,160** per article plus local taxes. No overlength charges. IEEE member discount 5%; IEEE+Society member 20% (students excluded). There is a low-income-country discount, but the page does not say whether India qualifies. | https://ieeeaccess.ieee.org/about-ieee-access/article-processing-charges/ |
| Review | **Single-anonymized**; at least 2 reviewers; **binary** accept/reject after review; on average 4 weeks to decision; average acceptance rate stated as **20%**. | https://ieeeaccess.ieee.org/about/rapid-peer-review/ |
| Reviewer criteria | "Is the paper technically sound?"; experiments "performed to a high technical standard" and "described in sufficient detail"; conclusions "supported by the data"; papers "are not necessarily expected to have a high level of novelty". | https://ieeeaccess.ieee.org/reviewers/reviewer-guidelines/ |
| Deadline | Rolling (no deadline stated). | submission-guidelines page above |

### IEEE Transactions on AgriFood Electronics (TAFE)

| Fact | Value | Source |
|---|---|---|
| Scope | Circuits and systems integrating sensors, actuators and interfaces across the agrifood chain. Submissions need a "demonstrated synergy between AgriFood and circuits/systems". | https://ieee-cas.org/node/3706 and https://ieee-cas.org/publication/ieee-transactions-agrifood-electronics |
| Length | Regular articles: 8 pages, two-column. **US$200 per page** from page 9. Reviews: 12 pages (proposal first). | https://ieee-cas.org/node/3706 |
| Format | IEEE Transactions template; abstract 100-250 words; at least 5 keywords; single PDF; ORCID required. | same |
| OA / APC | Hybrid. Traditional publication is free; OA costs **US$2,645** on acceptance. | same |
| Review | Type (single or double) not stated; at least two reviewers; target first decision in 60 days, final in 120. | same, and the publication page |
| Deadline | Rolling. | same |

### IEEE JSTARS (journal, fully open access)

| Fact | Value | Source |
|---|---|---|
| Scope | Applied remote and in situ sensing and applied modelling; "technical content of papers must be both new and significant". | https://www.grss-ieee.org/publications/journal-of-selected-topics-in-applied-earth-observations-and-remote-sensing/ |
| APC | **US$1,800** for submissions on or after 1 Jan 2025. | https://www.grss-ieee.org/publications/jstars-information-for-authors/ |
| Review | **Single-blind**; at least two reviewers. | same |
| Template | Double column, IEEE template (LaTeX preferred). | same |
| Page limit / overlength | **Not stated** on either page fetched. | - |

### IEEE Geoscience and Remote Sensing Letters (GRSL)

| Fact | Value | Source |
|---|---|---|
| Scope | Short papers on "new ideas and formative concepts" in remote sensing. | https://www.grss-ieee.org/publications/geoscience-and-remote-sensing-letters/ |
| Length | **5 pages maximum.** Pages 1-3 have no mandatory charge. Pages 4-5 cost US$230/page for non-GRSS members and are free for GRSS-member corresponding authors (submissions from 1 Jun 2025). | same |
| OA | Hybrid; OA fee **US$2,645**. | same |
| Turnaround | "Average turnaround time close to 30 days". | same |

### IEEE Transactions on Computational Social Systems (TCSS)

| Fact | Value | Source |
|---|---|---|
| Scope | Modelling, simulation and analysis of social systems from quantitative or computational perspectives. | https://www.ieeesmc.org/publications/transactions-on-computational-social-systems/ |
| Review | **Single-anonymous**; at least 2 reviewers. | same |
| Length | Regular papers "normally about 10 TRANSACTIONS pages"; **US$175/page** over 10; at most 2 overlength pages. | https://www.ieeesmc.org/publications/transactions-on-computational-social-systems/information-for-authors/ |
| OA | Hybrid; OA **US$2,150**. | same |

### IEEE IGARSS 2027 (conference)

| Fact | Value | Source |
|---|---|---|
| When / where | 11-16 July 2027, Harpa, Reykjavík, Iceland. | https://2027.ieeeigarss.org/ |
| Submission types | **Full paper: 4 pages** (needed for IEEE Xplore); abstract 400-600 words (not in Xplore); recently published Q1 journal articles (published after 1 Jan 2026). | https://2027.ieeeigarss.org/call_for_papers.php |
| Dates | Portal opens **10 Nov 2026**; submission deadline **11 Jan 2027**; notification 12 Mar 2027; final manuscripts 30 Apr 2027. | https://2027.ieeeigarss.org/important_dates.php |
| Review type | Not stated on the pages fetched. | - |

### IEEE GHTC (Global Humanitarian Technology Conference)

| Fact | Value | Source |
|---|---|---|
| Latest edition | GHTC 2026, 7-10 Oct 2026, Boulder. Full-paper deadline was 13 May 2026 (**passed**). | https://ieeeghtc.org/author-central/call-for-papers/ |
| Format | Full papers 4-8 pages in IEEE Xplore; 2-page oral-only abstracts. | same |
| Review | **Single-blind.** | same |
| Relevant tracks (2026) | "Equitable and Just Access to Water, Food, and Energy"; "Disaster Mitigation, Climate Resilience, Preparedness, Response, and Recovery". | same |
| 2027 | No call published as of 2026-10-16. | same |

### IEEE Conference on AgriFood Electronics (CAFE)

- CAFE 2026 took place in Cagliari, 23-25 Sep 2026 (**passed**). Source: https://ieee-cas.org/event/conference/2026-ieee-conference-agrifood-electronics. No CAFE 2027 call was found.

### India-based IEEE conferences

| Venue | Status | Source |
|---|---|---|
| INDICON 2026 | 18-20 Dec 2026, Sri Sai Ram Engineering College, Chennai. Submission deadline **31 Aug 2026 (passed)**. Page limits and review type not stated on the page. | https://ieeeindiacouncil.org/ieee-india-council-international-conference-indicon-2026/ |
| CONECCT 2027 | Only a third-party aggregator listing was found (deadline 15 Dec 2026, conference 13 Mar 2027, Bangalore). **Unverified**; the official 2027 site was not located. The 2026 edition site is https://2026.connect.ieeebangalore.org/. | https://www.myhuiban.com/conference/4809.md (aggregator, not official) |

## Recommendation

### Primary: IEEE Access, as an "Applied Research" article

**Why:**

1. **Scope fit.** The contribution is an integrated system: a context-gated LLM assistant plus a deterministic, policy-versioned claim engine with geometry, document, photo, satellite and weather evidence. Access accepts multidisciplinary applied systems. The other journals each cover one slice: JSTARS and GRSL the remote sensing, TAFE the electronics, TCSS the social systems.
2. **No page pressure.** The system needs room for architecture, the rule specification, threat model and limitations. TAFE (8 pages) and GRSL (5 pages) would force us to drop the honest-limitations material that protects the paper.
3. **Review criteria favour soundness over novelty** ("not necessarily expected to have a high level of novelty"), which matches what we can defend: a careful design with conformance tests, not a new algorithm.
4. **Rolling submission.** There is no deadline to rush the evidence for.

**Formatting:** the IEEE Access template, **not** the generic `IEEEtran` class in journal mode that `manuscript/main.tex` uses (`\documentclass[journal]{IEEEtran}`). *Update 2026-10-16:* the manuscript is now ported to `manuscript/main-access.tex` (`\documentclass{ieeeaccess}`, 7 pages). It is **not submission-ready**: author names and biographies are missing, and other blockers are listed in `manuscript/README.md`. `main.tex` stays as the IEEEtran version. Double column; aim for 20 pages or fewer. Single-anonymized review, so author names stay on the manuscript and anonymisation is not needed. APC US$2,160 (fully OA). Check the IEEE-member discount and the institution's library deposit account.

**What reviewers will likely demand, and how we stand:**

| Likely demand | Grounded in | Our position |
|---|---|---|
| "Quantitative results for validation of the approach" | Access Applied Research requirement (submission guidelines page) | We have conformance and synthetic results only. They must be framed as **verification of the design**, not validation of accuracy, and the paper must say so in the abstract. Risk: a reviewer may reject on this point alone. |
| Conclusions "supported by the data" | Reviewer guidelines | Remove any claim of fraud detection, loss estimation or improvement over published systems (already listed in `research_gap.md`). |
| A baseline comparison | Standard reviewer expectation (inferred) | Internal ablations exist: v1 photo-only vs the v2 gate, component knock-outs, and the previous vs new follow-up rule. External baselines (AgroLLM, Farmer.Chat) are not reproducible on our data, so state that. |
| Real-world satellite evidence | The live case studies are the only real-data component | Report all 12 areas, including the 3 inconclusive, with scene dates, cloud fractions and valid-pixel fractions. Present them as **acquisition-feasibility** evidence, not damage detection. |
| Expert-rated chat answers (RQ2) | Every agri-LLM paper reviewed reports answer quality [ravindran2026; singh2024; agriregion2025] | **Pending.** Strongly advised before submission: even a small expert-rated set (for example 2 raters, around 50 to 100 bilingual questions, with kappa) would much improve the paper's chances. |
| Reproducibility | Access requires experiments "described in sufficient detail" | Partly. We have a seeded `npm run eval` and policy hashes. Commits are recorded for the synthetic results (`522d212`) and the RAG run (`b760596`), both from working trees with uncommitted changes. The 2026-10-16 satellite and acceptance JSONs record no commit. The satellite script now records a provenance block, per-case thresholds and all notes, but not yet the post-event scenes: that waits on the adapter returning `discovery.scenesByWindow` (plan Part D, PC-7; status 2026-10-16). *Update, later on 2026-10-16:* the adapter now returns `discovery.scenesByWindow` (PC-7 passes), so future runs also record the post-event scenes. The 2026-10-16 satellite JSON still lacks them. Its 2026-10-16 provenance is reconstructed in `evaluation/live/satellite_case_studies_2026-10-16.provenance.md`. Release the code and the synthetic scenario generator. |
| Ethics and privacy | Farmer data, land records | Cover from `ethics_privacy_legal.md`. State that no official land-record API is used. |

### Backup: IGARSS 2027 full paper (4 pages), satellite-evidence component only

**Why:**

- It is a fixed, near deadline (**11 Jan 2027**; portal opens 10 Nov 2026) for a self-contained piece: per-claim Sentinel-2 L2A dNDVI with SCL masking over farmer polygons, and how often Tamil Nadu post-event windows are usable. This is the timing and cloud question that Ursu 2025 and Ha 2022 raise.
- IEEE Xplore indexing; GRSS audience; 4 pages fits a feasibility study.
- An IGARSS paper does not block the Access journal paper, provided the journal version is substantially extended. Check IEEE prior-publication policy and cite the conference paper.

**Formatting:** 4-page full paper (the IGARSS template; the CFP page does not name the class, so download it from the IGARSS site when the portal opens). Review type is not stated.

**What reviewers will likely demand:** an RS audience will ask for ground truth, or at least an independent reference such as a flood extent map, SAR, or a district crop-loss report, for the 3 events. They will ask for a comparison with Sentinel-1 (the standard for cyclone-season cloud [chakraborty2021]), valid-pixel statistics for small parcels, and a justification for the 0.15 NDVI-drop threshold on Tamil Nadu crops (Ursu 2025 used 0.10 and 0.20). Without these the paper would read as a pipeline demo. The minimum credible additions: (a) per-area valid-pixel fractions and scene dates; (b) a timing-sensitivity analysis like Ursu Table 4; (c) agreement with one independent, documented event-extent product, if one can be located and verified.

### Not recommended now (and why)

- **TAFE:** in scope only with a circuits/systems element ("demonstrated synergy between AgriFood and circuits/systems"). Vivasayi AI is a software system, so a desk rejection on scope is a real risk. The 8-page limit is tight.
- **JSTARS / GRSL:** these require remote-sensing content that is "new and significant" (JSTARS) or a "new idea" in letter form (GRSL). Our satellite component uses an established method without validation. Revisit once labelled events exist.
- **TCSS:** the fit is weak. We have no social-system modelling or user data.
- **GHTC:** a good thematic fit (food security, disaster tracks; humanitarian framing), but the 2026 deadline has passed and no 2027 call exists yet. Re-check ieeeghtc.org in early 2027 as an alternative to IGARSS.
- **INDICON 2026:** deadline passed. **CONECCT 2027:** deadline unverified (aggregator only). Confirm on the official site before planning around it.

## Caveats

- Acceptance rates, fees and dates are as stated on the pages on 2026-10-16. IEEE Access's own page says 20%; a search snippet from another IEEE Access page said 27%. Use the figure from the page you cite.
- "What reviewers will likely demand" is my reading of each venue's stated criteria plus the evidence norms in the papers reviewed. It is not a guarantee of any reviewer's behaviour.

## Errata (2026-10-16)

Each correction was checked against the repository files.

| Was | Now | Checked against |
|---|---|---|
| `manuscript/main.tex` uses "the generic `IEEEtran` conference class" (`\documentclass[conference]{IEEEtran}`) | journal mode (`\documentclass[journal]{IEEEtran}`) | `manuscript/main.tex` line 1 |
| "a justification for the 0.10-style thresholds" | "the 0.15 NDVI-drop threshold (Ursu 2025 used 0.10 and 0.20)" | `src/config/verificationPolicy.js` `SHARED_TUNING.satellite.ndviDropSupport` = 0.15 |
| Template row: "Word or LaTeX source plus a matching PDF; maximum 40 MB" | Adds the all-authors biography requirement, the page's exact wording and both template URLs (a later correction, 2026-10-16) | https://ieeeaccess.ieee.org/authors/submission-guidelines/, fetched 2026-10-16 |
| Reproducibility: "recorded commits" | Commits are recorded for the synthetic results and the RAG run, both from dirty trees. The 2026-10-16 satellite and acceptance JSONs record none. | `evaluation/results/*.json` `environment.commit` = `522d212` (`dirty: true`); `evaluation/live/rag_retrieval_2026-10-16.json` `commit` = `b760596` (`dirtyWorkingTree: true`); `satellite_case_studies_2026-10-16.json` and both `acceptance_*_2026-10-16.json` have no commit field |
