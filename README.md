# CampusFest Growth OS

CampusFest Growth OS is an AI-powered growth intelligence and execution platform developed for the **RISA Labs Associate Product Manager – Growth Challenge**. Designed to bridge the gap between growth strategy and on-ground execution, the platform transforms historical attendee data into actionable insights through seven interconnected modules covering executive analytics, acquisition funnel analysis, campaign management, experimentation, budget optimization, task management, and an intelligent AI Growth Copilot. It enables users to evaluate growth opportunities, prioritize campaigns using RICE scoring, simulate 4,000 and 6,000 attendee scenarios under a ₹3 lakh marketing budget, and make evidence-backed decisions. Powered by React, TypeScript, Supabase, and Google Gemini, the platform incorporates secure data access, dynamic analytics, persistent workflows, and human-in-the-loop AI recommendations while maintaining a clear distinction between historical evidence and projected outcomes. CampusFest Growth OS demonstrates how product thinking, growth strategy, data analytics, and AI can come together to turn ambitious growth targets into measurable, actionable execution.

- **Live application:** [CampusFest Growth OS](https://festival-funnel-studio.vercel.app)
- **Source:** [GitHub repository](https://github.com/Tulip-ing/campusfest-growth-os) · [backend-integration branch](https://github.com/Tulip-ing/campusfest-growth-os/tree/backend-integration)
- **Stack:** React, TypeScript, Tailwind CSS, shadcn/ui, Vite, TanStack Start, Supabase Auth and PostgreSQL, Supabase Edge Functions, Gemini and Vercel.

## Table of contents

1. [Problem Statement](#1-problem-statement)
2. [Research and Methodology](#2-research-and-methodology)
3. [Data Sources and Provenance](#3-data-sources-and-provenance)
4. [Historical Performance Analysis](#4-historical-performance-analysis)
5. [Detailed Calculations](#5-detailed-calculations)
6. [Growth Strategy and Proposed Interventions](#6-growth-strategy-and-proposed-interventions)
7. [Prioritization Framework](#7-prioritization-framework)
8. [Budget Allocation and Scenario Modelling](#8-budget-allocation-and-scenario-modelling)
9. [Key Assumptions](#9-key-assumptions)
10. [Experimentation and Decision Framework](#10-experimentation-and-decision-framework)
11. [Product Features](#11-product-features)
12. [AI Growth Copilot](#12-ai-growth-copilot)
13. [System Architecture](#13-system-architecture)
14. [Tools and Technologies Used](#14-tools-and-technologies-used)
15. [Setup and Installation](#15-setup-and-installation)
16. [Testing and Validation](#16-testing-and-validation)
17. [Known Limitations](#17-known-limitations)
18. [Future Scope](#18-future-scope)
19. [Conclusion](#19-conclusion)

## 1. Problem Statement

Challenge A asks a growth lead to choose a Tier 1 Indian city and maximize the number of people who physically attend a major college festival. The business objective is **unique verified external attendance across both days**, with a **₹3,00,000 marketing cap** and **eight weeks of promotion**. Reach, bookings, registrations and RSVPs are leading indicators. A repeat check-in is useful for operations and counts once in the two-day attendance outcome.

New Delhi, around Delhi University North Campus, was selected for its campus networks and access to schools, other universities, private colleges and young professionals. Campus partners give the plan a channel for reaching peer groups. Metro access makes participation more feasible. An approved venue and its operating conditions remain prerequisites. [University of Delhi North Campus](https://www.du.ac.in/index.php?page=north-campus)

The **4,000 base case** asks whether campus-led acquisition can generate 7,460 registrations and convert 53.62% of them, with ₹75 marketing cost per attendee. The **6,000 stretch case** assumes broader partnerships, greater organic reach, improved reach-to-registration conversion and realization of the proposed campaign portfolio, including the conditional finale. Both scenarios require a large acquisition-efficiency gain over the 2,050-person historical benchmark. The product objective is to let a small team detect misses early, protect the budget, assign corrective actions and keep forecasts identifiable as forecasts.

## 2. Research and Methodology

| Research question | Evidence and method | Decision for the plan or product |
| --- | --- | --- |
| How did visitors behave? | Reconciled verified admissions by external person key and event day. There were 725 return visitors across the two days. | Use distinct festival attendance as the outcome and keep daily counts separate for operations. |
| Where does the funnel lose people? | Joined historical people, registrations, the latest eligible registration status and verified admissions at end-of-day snapshots. Attributed leads converted to registration at 80%, and 68.75% of attributed registrants showed up. | Track registration and attendance as separate stages. Test leading indicators before event day. |
| Which channels merit a pilot? | Historical first-touch channel comparison. Campus Ambassadors recorded 390 attributed attendees, ₹42,000 spend and ₹107.69 per attendee. Paid Social recorded 340, ₹93,000 and ₹273.53. | Prioritize a bounded campus-led experiment. The figures describe attribution and can reflect audience selection, channel interaction and timing. |
| Which audiences can we segment? | Historical data supports campaign, registration state and day. The workbook lacks reliable age, college and location attributes. | Use the five Delhi audience cohorts exclusively for planning. Validate the mix through partner feedback and privacy-conscious intake during the pilot. |
| Which levers are plausible? | Desk review of IIT Delhi Rendezvous and BITS Pilani Oasis programme examples, plus IIT Bombay Techfest’s school track. Event formats show precedent for competitions, headline performances and school participation. Format-level incremental attendance is unavailable. | Test peer-led ticketing and competitions first. Require signed funding and operational approvals for the finale. [IIT Delhi Rendezvous campus-life overview](https://academics.iitd.ac.in/campus-life/) · [BITS Pilani Oasis recap](https://www.bits-pilani.ac.in/wp-content/uploads/BITScan_Issue-45_05052025_Sem1.pdf) · [IIT Bombay school-track brief](https://techfest.org/media/compiProbStatement/SparkX_Techfest_2026.docx_compressed.pdf) |
| When should the team change course? | Mapped a measurable leading indicator and an operational or cost guardrail to each idea. | Use W2, W3 and W6 reviews, experiment observations and a task workflow. Treat thresholds as decision rules to validate in the field. |

This is workbook analysis and desk research. The strategy assumptions have no supporting primary surveys, interviews or completed New Delhi pilots.

## 3. Data Sources and Provenance

| Dataset or reference | Type | Source | Purpose | Processing | Limitations |
| --- | --- | --- | --- | --- | --- |
| RISA Growth APM assignment brief | Requirements | Organizer-provided PDF | Defines Challenge A, the strategy deck and the working growth center | Read against the three strategy slides and the application’s seven workflows | A case brief with incomplete operating information |
| CampusFest 2025 attendee dataset, `Attendee_Dataset.xlsx` | Sourced synthetic historical workbook | Assignment handoff | People, targets, campaigns, daily marketing, interest, registrations, registration history and check-ins | Validated private CSV extracts against the workbook, loaded into private PostgreSQL tables, typed and deduplicated by stable keys, served through aggregate SQL | First-touch attribution, aggregate reported reach, limited identity fields and admissions without exits |
| Additional Growth Planning Dataset | Proposed plans and operational templates | Private assignment handoff workbook and CSVs | New Delhi configuration, audience segments, funnels, campaign inputs, experiment gates and operation templates | Seeded applicable plan tables, kept operational observations and tasks separate | Benchmarks and thresholds are assumptions. Templates confer no evidence of campaign results |
| Final three-slide strategy, `RISA-Labs-Challenge-A.pptx` | Strategy artifact | Finalized case presentation | Governs targets, budget, priority and experiment decisions | Matched slide values with the planning workbook and implementation | Scenario arithmetic rests on resource, overlap, price and approval assumptions |
| Derived metrics and forecasts | Calculations | Original workbook, plan data, SQL and TypeScript | Funnel ratios, unique attendance, CPA, RICE and what-if scenarios | Recomputed cohort joins in Python and live SQL, checked planning formulas against inputs | Ratios require aligned denominators. Linear interpolation and portfolio addition simplify demand |

**Evidence labels.** **SOURCE** means a recorded result in the fictional 2025 baseline. **DERIVED** means arithmetic or aggregation from stated inputs. **ASSUMPTION** is an unverified planning input, while **FORECAST** is its modeled output. **WORKING** identifies session-entered data or approved changes. **SIMULATED** identifies a practice observation. New Delhi has no verified actuals in this submission. Raw workbooks and CSVs remain private. The public app serves historical aggregates.

## 4. Historical Performance Analysis

Historical snapshot through **20 April 2025**, independently recomputed from the original workbook and validated against live PostgreSQL.

| Metric | Historical value |
| --- | ---: |
| External records | 3,625 |
| Attributed leads | 3,500 |
| Registrations | 2,800 |
| Verified attendees | 2,050 |
| Attributed attendees | 1,925 |
| Walk-ins | 125 |
| Marketing expenditure | ₹2,74,000 |
| Cost per verified attendee | ₹133.66 |
| Day 1 attendance, 12 April | 1,430 |
| Day 2 attendance, 13 April | 1,345 |
| Both-day attendance | 725 |

- External people are counted once by stable person ID. An attributed lead has a first campaign ID. The registration count uses distinct external people with a registration, independent of their latest status.
- Attendance requires an external person with an **admitted and verified** event. Event IDs remove duplicate input records. Person IDs deduplicate repeat admissions within and across days. The 125 verified people without a first campaign ID were also absent from the workbook registration cohort.
- Exact repeated IDs removed from raw processing include **2 daily marketing rows, 4 registration history rows and 20 check-in rows**. A fresh join confirmed that all **2,800 registrants** and all **1,925 attributed attendees** align in the attributed registration funnel at the final snapshot.
- Date controls use the end of the selected day in **Asia/Kolkata**. The latest effective target and registration status at that point apply. For example, the 11 April snapshot has zero verified event attendees and 12 April has 1,430. Unknown demographics, cross-platform identity coverage and exits remain unavailable.

## 5. Detailed Calculations

Percentages below use unrounded inputs and are displayed to two decimals where useful.

| Metric | Formula and substitution | Interpretation |
| --- | --- | --- |
| Attributed lead to registration | 2,800 / 3,500 × 100 = **80%** | 700 attributed identified people had no registration. |
| Attributed registration to verified attendance | 1,925 / 2,800 × 100 = **68.75%** | 875 did not have a verified attendance record. Both groups are aligned by source ID. |
| Attributed lead to verified attendance | 1,925 / 3,500 × 100 = **55%** | Walk-ins are outside this campaign funnel. |
| Historical blended marketing CPA | ₹2,74,000 / 2,050 = **₹133.66** | Marketing spend per verified external person, including walk-ins. |
| Historical attributed marketing CPA | ₹2,74,000 / 1,925 = **₹142.34** | The campaign spend totals reconcile to ₹2,74,000. This allocates that spend to first-touch attributed attendees as a diagnostic ratio. |
| Historical marketing cost per registration | ₹2,74,000 / 2,800 = **₹97.86** | A useful baseline for the efficiency demanded by the Delhi funnel. |
| Two-day unique verified attendance | 1,430 + 1,345 − 725 = **2,050** | Subtract the intersection once. |
| Historical spend vs revised budget | ₹2,74,000 / ₹3,00,000 × 100 = **91.33%** | ₹26,000 remained against the revised budget. The original ₹2,40,000 ceiling was superseded. |
| Historical attendance vs revised target | 2,050 / 2,200 × 100 = **93.18%** | 150 below the revised target. |
| Base growth vs actual | (4,000 − 2,050) / 2,050 × 100 = **95.12%** | 1,950 extra unique verified attendees. Against the revised target, growth is **81.82%**. |
| Stretch growth vs actual | (6,000 − 2,050) / 2,050 × 100 = **192.68%** | 3,950 extra attendees. Against the revised target, growth is **172.73%**. |
| Target CPA and improvement | ₹3,00,000 / 4,000 = **₹75** and ₹3,00,000 / 6,000 = **₹50**. Reduction vs ₹133.66 = **43.89% / 62.59%** | Both scenarios demand a substantial reduction in acquisition cost per attendee. |
| Projected funnel efficiency | Base 7,460 / 1,40,000 = **5.33%**, 4,000 / 7,460 = **53.62%**. Stretch 11,250 / 1,80,000 = **6.25%**, 6,000 / 11,250 = **53.33%** | Stretch depends chiefly on a broader audience and better registration conversion. Historical identified leads and forecast reach are different stages. |
| Planned commitment | ₹85k + ₹75k + ₹40k + ₹35k + ₹25k = **₹2,60,000**. Add ₹40k reserve to reach **₹3,00,000**, or 100% planned utilization | Campaign allocation represents 86.67% of the cap, with 13.33% reserved. |

Campaign uplift is modeled as **eligible reach × net check-in lift per eligible prospect**. The five substitutions yield **4,000 × 17.5% = 700**, **2,400 × 20% = 480**, **3,800 × 10% = 380**, **1,350 × 20% = 270**, and **850 × 20% = 170**. These are proposed net impacts after assumed overlap. Confidence adjusts priority in RICE and does not reduce these raw lift projections. See the worked gate example in [Section 10](#10-experimentation-and-decision-framework).

## 6. Growth Strategy and Proposed Interventions

The first three age bands account for **90% of planned attendance**. The target mix is school students 15–19 (**25%**), college students 20–24 (**45%**), young professionals 25–29 (**20%**), working adults 30–39 (**7%**) and mature adults 40–55 (**3%**). The deck’s market sizing assumes 30 million metro residents × 62% in the eligible age range = **18.6 million TAM**. Applying 20% interested and accessible gives **3.72 million SAM**. The 4,000–6,000 event scenarios are the proposed attainable audience. These are planning inputs without measured Delhi population, eligibility or conversion evidence in the historical workbook.

| Intervention | Audience and bottleneck | Mechanism and execution | Marketing budget / projected lift | Risks and success signals |
| --- | --- | --- | ---: | --- |
| **Group Passes** | College peers whose plans stall at solo purchase | Offer groups of six or more a lower per-person rate. Pilot at 10 colleges through societies and ambassadors in W1–2, then scale in W3–8 if justified | ₹85k / +700 | Discount can subsidize existing demand. Track seats per eligible visitor, friends per order, cost per extra seat and unique check-ins. |
| **Campus Showdown** | Student teams and supporters who need a reason to attend | Run street-dance and band qualifiers with live finals. Recruit in W1–2, qualify in W3–6, host in W8. Use societies, judges and the finals stage | ₹75k / +480 | Weak team commitment or limited supporter demand. Track team entries, finalist confirmation and supporter arrivals. |
| **Star Attraction** | Cross-age finale demand, especially students and young professionals | Test a national artist concept against a student-finale teaser in W1–3. Promote in W4–8 only with sponsor-funded artist and production costs and approved external entry | ₹40k / +380 conditional | Early commitments could lock in spend or exceed safe demand. Track relative RSVP lift, approved capacity and verified arrivals. |
| **School Outreach** | Class X–XII cohorts facing consent, transport and timing barriers | Pilot a morning quiz, showcase or tour with five schools in W1–3. Confirm cohorts in W4–7 and host in W8 | ₹35k / +270 | Seat commitments may fall through. Track teacher-confirmed seats, consent, safeguarding, transport and verified arrivals. |
| **Comedy Event** | Young professionals looking for a defined weekend activity | Test one comedy and food slot with alumni and creator links in W4–6, confirm in W7, host in W8 on the shared stage with vendors | ₹25k / +170 | Clicks may fail to convert. Track confirmed RSVPs, cost per RSVP and cost per verified attendee. |

Lift figures are hypotheses. The programme and the growth team would track verified unique check-ins through authorized measurement after the event, with repeat attendees counted once.

## 7. Prioritization Framework

**RICE = (Reach × Impact × Confidence) / Effort.** Reach is modeled eligible people per initiative. Impact is the decimal net check-in lift per eligible prospect, not a generic ordinal scoring scale. Confidence is a **0–100%** planning judgment about evidence strength, entered as a fraction. Effort is **core team person-weeks**. The scores below match the deck, planning workbook and application baseline. Their precision reflects the arithmetic.

| Rank | Initiative | Reach | Impact | Confidence | Effort | Score | Planning rationale |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | Group Passes | 4,000 | 17.5% | 85% | 2.0 | **297.5** | Largest addressable campus pilot and familiar peer acquisition. Price incrementality remains unproven. |
| 2 | Campus Showdown | 2,400 | 20% | 80% | 2.0 | **192.0** | Competitions create a reason to register and attend. Team recruitment and judges constrain execution. |
| 3 | Star Attraction | 3,800 | 10% | 45% | 2.5 | **68.4** | Wider prospect pool, discounted for funding, entry and uncertain RSVP lift. |
| 4 | School Outreach | 1,350 | 20% | 70% | 3.0 | **63.0** | Coordinated cohorts may convert well, but teacher outreach and safeguards increase effort. |
| 5 | Comedy Event | 850 | 20% | 60% | 2.0 | **51.0** | A bounded audience and unproven creator economics justify a small shared-stage pilot. |

For Group Passes, **(4,000 × 0.175 × 0.85) / 2 = 297.5**. The top two use **₹1,60,000** for **1,180 modeled attendees**, or 59% of the modeled increment. Run those first. Fund the star only with signed sponsor coverage and entry approval. Cap the school pilot and hold comedy at one slot until verified economics support expansion. RICE prioritizes learning and effort. The budget and pilot guardrails determine whether to scale.

## 8. Budget Allocation and Scenario Modelling

| Metric | 4K base | 6K conditional stretch |
| --- | ---: | ---: |
| Marketing cap | ₹3,00,000 | ₹3,00,000 |
| Estimated unique reach | 1,40,000 | 1,80,000 |
| Reach to registration | 5.33% | 6.25% |
| Required registrations | 7,460 | 11,250 |
| Registration to attendance | 53.62% | 53.33% |
| Projected unique attendees | 4,000 | 6,000 |
| Reach to attendance | 2.86% | 3.33% |
| Budget per registration | ₹40.21 | ₹26.67 |
| Budget per attendee | ₹75 | ₹50 |
| Share of assumed two-day ceiling of 7,000 | 57.14% | 85.71% |


The base funnel is built from cohort-level assumptions. The attendance shares in Section 6 come from these attendee counts.

| Age band | Estimated reach | Registration rate | Registrations | Assumed show-up | Attendees |
| --- | ---: | ---: | ---: | ---: | ---: |
| 15–19 | 25,000 | 8.0% | 2,000 | 50% | 1,000 |
| 20–24 | 40,000 | 7.5% | 3,000 | 60% | 1,800 |
| 25–29 | 40,000 | 4.0% | 1,600 | 50% | 800 |
| 30–39 | 20,000 | 2.8% | 560 | 50% | 280 |
| 40–55 | 15,000 | 2.0% | 300 | 40% | 120 |
| **Total** | **1,40,000** | **5.33%** | **7,460** | **53.62%** | **4,000** |

For example, the college-student forecast is 40,000 × 7.5% × 60% = 1,800. The historical data does not support these age-specific rates.

**Portfolio and reserve.** The five allocations in Section 6 total ₹2,60,000. The ₹40,000 reserve stays inside the same cap and the strategy calls for releasing it after a scale gate clears. The modeled portfolio contributes +2,000 at full realization. With the finale removed and other estimates unchanged, the scenario falls to **5,620** before any reallocation.

**What-if behavior.** The planner lets users select campaigns, adjust the realization percentage and vary the displayed reserve. It calculates **4,000 + round(selected lift × realization)** and linearly interpolates reach and registrations between its anchors using the share of the 2,000 gap realized. For example, at 50% realization for all five ideas it shows **5,000 attendees**, **1,60,000 reach**, and **9,355 registrations**. Editing a campaign allocation changes total commitment and budget headroom. The UI flags combined allocation and reserve overspend. The database enforces the ₹3 lakh cap on the session’s campaign allocations. Spending more does not automatically create lift.

**Conversion and cost sensitivity.** Holding 7,460 registrations fixed, a 5 percentage-point show-up loss is approximately **373 fewer attendees**. At the stretch registration count the same miss is approximately **563 fewer attendees**. At the historical CPA of ₹133.66, ₹3 lakh / ₹133.66 yields about 2,244.5, or **2,244** whole attendees at unchanged unit economics. These are independent stress tests, not alternative predictions.

**Constraints worth resolving before spend.** The base comparison already uses all ₹3 lakh. Adding ₹2.60 lakh of campaign costs on top would imply ₹5.60 lakh before any separate reserve. The planning envelope funds both only if those allocations replace or fund work already included in the cap. The group-pass allocation divided by modeled lift is **₹85,000 / 700 = ₹121.43** per modeled attendee. The **₹40** pilot guardrail measures cost per incremental paid seat under a different scope and denominator. Reconcile subsidy and shared campaign costs before scaling. Platform reach, cross-campaign overlap and repeat registrations require deduplication before summing. Production, artist fees, security, facilities and other operational costs sit outside marketing CPA. The sponsor-dependent finale needs separate funding. The 7,000 ceiling assumes turnover, and a modeled two-day total offers no evidence about concurrent occupancy.

## 9. Key Assumptions

| Assumption | Rationale | Business impact | Risk if wrong | Validation |
| --- | --- | --- | --- | --- |
| Delhi campus networks can deliver 1.4–1.8 lakh estimated unique reach | Campus societies and partners create repeated distribution opportunities | Sets the top of the funnel | Reach may overlap heavily or access may be restricted | Track active partners and deduplicated opt-in reach where possible |
| Registration rates of 5.33% / 6.25% and show-up near 53% | Bottom-up cohort estimates and sensitivity to audience relevance | Drives required bookings and turnout | Audience mix and travel could shift both rates | Monitor weekly cohorts and verify admissions by source |
| Groups of six or more respond to a discount | Peer plans may reduce booking friction | Can raise bookings and attendance | Subsidy may displace solo purchases | Matched offers, holdout check-ins and incremental-cost review |
| ₹75 / ₹50 marketing CPA is feasible | Organic distribution and partners are expected to lower marginal cost | Determines attainability under the cap | Paid demand or partner overhead lifts CPA | Reconcile fully allocated costs and incremental attendance |
| Five ideas deliver +2,000 net lift at full realization | Portfolio provides several reasons to attend | Closes the base-to-stretch gap | Shared audiences can be credited to several ideas | Deduplicate verified attendance and use holdouts or matched cohorts |
| 90% of attendance is aged 15–29 | Programme and channels are youth-oriented | Directs creative and partnerships | School, college and young-worker balances may differ | Privacy-conscious cohort sampling and partner feedback |
| Venue can host 3,500 at once and 7,000 unique across two days | Turnover is assumed in the deck | Shapes traffic and slot planning | Safety capacity or turnover could be lower | Approve safe capacity and monitor simultaneous entry and exit counts |
| Cost, staffing and sponsorship hold | 20 core team members, 100 ambassadors and 50+ institutions are planning inputs | Conditions programme scale | Staff availability or sponsor commitments could slip | Confirm named owners, vendor quotes, approvals and sponsor coverage |
| Pilot thresholds are operationally useful | Early decisions must happen before irreversible spend | Determines release of effort and reserve | Thresholds may have insufficient power or misaligned spend definitions | Pre-register outcome definitions, review sample sizes and calibrate against results |

## 10. Experimentation and Decision Framework

| Gate | Hypothesis and test design | Primary metric and guardrails | Decision |
| --- | --- | --- | --- |
| Group Passes, W2 | Compare a discounted group offer against solo pricing for comparable eligible audiences | Relative paid-booking lift, at least 200 eligible visitors per arm and ≤₹40 per extra paid seat | Scale at ≥15% with cost and sample gates cleared. Iterate on positive lift if a scale gate is missed. Stop at ≤0% on sufficient evidence. |
| Campus Showdown, W2 / W6 | Recruit teams by format and track supporter links. This pilot has no formal control | Eligible team entries, followed by finalist confirmation and supporting RSVPs | Scale recruitment at ≥30 teams, revise at 15–29, stop below 15. At W6 the operational decision is to retain formats with ≥75% finalist confirmation. The app collects finalist confirmation. Its W2 decision status still depends on team entries, so the W6 retention decision needs human review. |
| Star Attraction, W3 | Compare artist-profile messaging with a student-finale teaser | Relative RSVP lift, signed sponsor funding and approved external entry | Scale at ≥25% with both approvals, iterate at 10% to <25% with approvals, stop below 10% or with a refused gate. Missing approvals hold the app in awaiting data and block booking at the decision deadline. |
| School Outreach, W3 | Pilot with five schools. Teacher confirmation and approved operations matter more than page traffic | Confirmed seats, consent, transport and safeguarding | Scale at ≥100 with approvals, iterate at 50–99 or when remediable approvals block scaling, stop below 50 or if safeguarding is refused. Missing evidence holds the decision. |
| Comedy Event, W6 | Test one slot through tracked alumni and creator links | Confirmed RSVPs and marketing spend per confirmed RSVP | Scale modestly at ≥120 and ≤₹35 per RSVP. Iterate at ≥60 if a scale gate is missed. Stop paid promotion below 60. |

For equal arms of 200, a treatment with 46 paid seats versus 40 control gives **(46/200 − 40/200) / (40/200) × 100 = 15% relative lift**. Six extra seats give **₹240 / 6 = ₹40 per extra seat**, satisfying the numerical scale gates. This example is illustrative. A flat percentage threshold and minimum sample do not prove statistical significance. Use consistent exposure windows, interval estimates, guardrails for participant safety, and real check-ins to confirm value. Hold where prerequisites or required evidence are missing. The app displays **Awaiting data** to avoid treating missing observations as zero performance.

## 11. Product Features

| Module | User problem | Implemented functionality and business value |
| --- | --- | --- |
| Executive Overview | The team needs a shared view of goals and gaps | Live baseline and targets, New Delhi scenario numbers, campaign allocations and evidence warnings support a weekly decision meeting. |
| Funnel and Audience Analytics | Stage losses and daily attendance are hard to diagnose | As-of controls, cumulative historical data, campaign aggregates and clearly labeled plan segments help locate a bottleneck without conflating evidence types. |
| Campaign Management | Priorities, costs and owners drift across documents | Sort and filter the five seeded ideas and persist allocation, owner and status in the current workspace. Strategy forecasts remain read-only. |
| Experimentation and Decision Center | Teams need evidence to make consistent scale decisions | Enter working or simulated observations, apply the configured experiment gates and explain missing evidence before commitment. |
| Budget and Scenario Planner | Spend, reserves and conditional lift need visible trade-offs | Toggle campaigns, vary realization and reserve, and view modeled attendance and budget warnings. The what-if controls are exploratory. |
| Task Manager | Decisions can disappear between meetings | Create tasks with owner, due week and priority, update status and see approved Copilot tasks in the same private workspace. |
| AI Growth Copilot | Investigations and follow-up actions consume analyst time | Retrieve supported aggregate and planning evidence, answer with tool traces and turn recommendations into proposals awaiting confirmation. |

## 12. AI Growth Copilot

The browser sends authenticated questions to `supabase/functions/copilot/`. Gemini can request an allow-listed tool rather than construct SQL. Historical tools read aggregate RPCs. Planning tools inspect baseline scenarios and session-scoped budgets, observations and tasks. The Edge endpoint can compare both contexts, while the app scopes conversation history to the chosen workspace.

A typical workflow is to ask why a historical channel appears efficient, check the cited tool and snapshot, then switch to planning and request a task to test that hypothesis. Live verification confirmed that the comparison used historical and planning tools and that Gemini’s campaign counts and economics matched the approved aggregate API.

A proposal persists as a pending record. The approved server operation resolves only a stored proposal belonging to the authenticated user. PostgreSQL uses a row lock and transaction, so a repeat confirmation returns the existing result instead of creating another task. Rejection creates no task. Budget mutations are scoped and checked against the cap. Explicit limitations cover unsupported historical demographics, unique platform reach, causal lift and concurrent occupancy. Tool traces make the evidence inspectable. Review model recommendations before acting.

The configured primary returned HTTP 503 in release testing. The server-side alternate **Gemini 3.5 Flash-Lite** produced real grounded responses and proposals. Requests have per-model and overall deadlines. Rate limits, unavailable models and configuration errors surface clear status messages. Tool responses and prompts never carry raw attendee rows.

## 13. System Architecture

```mermaid
flowchart LR
    Browser["React and TanStack Start on Vercel"]
    Auth["Supabase Auth"]
    APIs["PostgREST and approved aggregate RPCs"]
    Plan[("PostgreSQL planning and proposals<br/>session RLS")]
    History[("Private historical schemas")]
    Edge["Copilot Supabase Edge Function"]
    Gemini["Google Gemini API"]

    Browser -->|Anonymous session| Auth
    Browser -->|Workspace reads and scoped writes| APIs
    Browser -->|Chat and approval with user token| Edge
    Edge -->|Validate user| Auth
    Edge -->|Allow-listed reads and controlled proposal resolution| APIs
    APIs --> Plan
    APIs -->|Aggregate-only historical RPCs| History
    Edge -->|Tool declarations and scoped evidence| Gemini
    Gemini -->|Tool requests and generated answers| Edge
```

The browser receives a publishable key and a user session. The historical `hist` and `analytics` schemas have no browser access. Historical RPCs expose approved aggregates and explicitly grant execution. Session-scoped rows and campaign overrides use RLS, and the privileged proposal resolver is available through the authenticated Edge Function. Gemini credentials live in Supabase secrets. Vercel serves UI routes and assets and uses only browser-safe Supabase configuration.

## 14. Tools and Technologies Used

| Tool | Role in the submission |
| --- | --- |
| Lovable | Generated the initial frontend shell and component structure. The implementation reused its design and navigation. |
| OpenAI Codex | Assisted with code integration, SQL and data checks, debugging, browser testing, deployment and documentation. |
| React, TypeScript, TanStack Start and Vite | UI, typed data contracts, routing, development server and production build. |
| Tailwind CSS and shadcn/ui | Existing design tokens, responsive layout and accessible UI primitives. |
| Supabase and PostgreSQL | Anonymous user authentication, RLS, aggregate APIs, session-owned operations and transactional approvals. |
| Supabase Edge Functions and Google Gemini | Authenticated tool calling, real model responses and explicit fallbacks with keys stored server-side. |
| Git, GitHub and Vercel | Version history, release branch and production hosting. |
| Excel, Python and SQL | Source workbook inspection, independent cohort and metric recomputation, import preparation and live verification. |
| Vitest, PGlite and Playwright | Frontend assertions, local PostgreSQL verification and browser workflow testing. |

The finalized presentation governs the product decisions and strategic assumptions. AI assistance helped implement and verify those decisions. The workbook, SQL checks and live browser results provide the evidence documented here.

## 15. Setup and Installation

### Local frontend

Prerequisites include Git, Node.js 22.12 or newer and npm. Backend setup also requires a Supabase account and CLI. The private PowerShell import requires the PostgreSQL `psql` client and authorized data access. Use the Supabase CLI already available locally or install it following its official instructions. [Supabase CLI setup](https://supabase.com/docs/guides/local-development/cli/getting-started)

```powershell
git clone https://github.com/Tulip-ing/campusfest-growth-os.git
Set-Location campusfest-growth-os
git switch backend-integration
npm.cmd ci
Copy-Item .env.example .env.local
npm.cmd run dev
```

Before running against a new project, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the ignored `.env.local`. The latter must be the project's publishable browser key. Use the local URL printed by Vite. Keep service-role keys, database credentials and Gemini credentials out of the browser and Git.

### Supabase and the private historical import

In Supabase Auth, enable **Allow anonymous sign-ins**. An anonymous browser login creates an authenticated user ID for isolated planning writes. For the live demo project, migrations and historical import are already complete. For a fresh authorized project, verify the target before applying:

```powershell
npx.cmd supabase login
npx.cmd supabase link --project-ref YOUR_PROJECT_REF
npx.cmd supabase db push --dry-run --remote
npx.cmd supabase db push --remote --yes
```

Request the original workbook and the authorized historical CSV package through the assignment owner or organizer’s private handoff. The SQL loader expects all 11 prepared CSVs, with headers matching the migrations and Excel serial dates matching the handoff format. Keep them outside the repository. Supply `DATABASE_URL` through your secure environment. The import refuses an existing load, runs in a transaction and rolls back if a verification assertion fails.

```powershell
.\scripts\import-historical.ps1 -CsvDirectory "C:\private\campusfest-historical-csvs"
npx.cmd supabase db query --file supabase/verify/verify_historical.sql --remote --yes
```

The historical verification file includes read-only SQL but requires the authorized database role. The CLI’s hosted read-only role lacks permission to run some restricted functions. `scripts/prepare-historical-import.py` can generate SQL outside the repository. The live management API rejected the single large file, so the deployment used private, retry-safe staging batches and a transactional merge. The `psql` path avoids the hosted request-size limit.

### Copilot and production

In the linked project’s Edge Function Secrets, set `GEMINI_API_KEY` and `GEMINI_MODEL` and optionally `GEMINI_FALLBACK_MODEL`. These are server settings. Use model IDs available to your account. The deployed function validates the Supabase user token.

```powershell
npx.cmd supabase functions deploy copilot --project-ref YOUR_PROJECT_REF --use-api --yes
npm.cmd run build
npm.cmd test
npx.cmd --no-install tsc --noEmit
```

For Vercel, configure the two browser-safe environment variables in Production and use the checked-in `vercel.json`. Vercel’s environment activates the Nitro Vercel adapter. Use the approved release branch when importing the repo. For a prebuilt release from an authenticated shell:

```powershell
npx.cmd vercel login
npx.cmd vercel link --yes --project festival-funnel-studio
$env:VERCEL = '1'
npm.cmd run build
# On Windows, apply the junction workaround below if the generated package is a junction.
npx.cmd vercel deploy --prebuilt --prod --yes
```

The verified Windows deployment needed the traced `tslib` junction in `.vercel/output/functions/__server.func/node_modules` materialized as real package files. Prefer a Linux/Vercel build for reproducibility. On Windows, after building and before deploying, run this from the repository root if Nitro generated a junction:

```powershell
$modules = (Resolve-Path '.vercel/output/functions/__server.func/node_modules').Path
$link = Get-Item -LiteralPath (Join-Path $modules 'tslib') -ErrorAction Stop
if ($link.LinkType -eq 'Junction') {
    $package = (Resolve-Path -LiteralPath $link.Target).Path
    if (-not $package.StartsWith($modules + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Generated dependency target is outside the function package.'
    }
    [IO.Directory]::Delete($link.FullName)
    Copy-Item -LiteralPath $package -Destination $link.FullName -Recurse
}
```

Verify the public alias after deployment. Review the auth domain configuration if enabling redirects or additional sign-in providers.

## 16. Testing and Validation

| Check | Verified release result |
| --- | --- |
| Historical metric accuracy and import | Independent Excel aggregation matched the 11 requested benchmarks. All **27 live historical SQL checks** passed after import and matched the local PostgreSQL harness. |
| Frontend and backend automation | **7 frontend tests** and **26 backend tests** passed. Coverage includes date changes, missing historical data, experiment gates, model errors and proposal flows. |
| Build and type checking | Production Vite/Nitro build, Vercel-targeted build, TypeScript check and Deno Edge Function check passed. |
| Database access and session isolation | Anonymous aggregate access worked. Raw history and unauthenticated planning access were denied. Signed-in sessions could access their own working data and could not read another session’s private rows or resolve its proposals. |
| Copilot proposals | Live Gemini emitted task proposals. Approval created one task, repeating approval returned the same result, rejection created none and cross-session resolution failed. |
| Live model evidence | Gemini 3.5 Flash-Lite used both history and planning tools for the scenario comparison and produced a campaign analysis matching the historical API, including a KPI and attribution caveat. |
| Public production smoke test | All seven Vercel routes returned HTTP 200. Live browser checks covered dates, charts, campaign budgets, experiments, tasks and a Gemini response with planning evidence. |
| Mobile and secrets | The 390 px viewport passed width checks without browser exceptions or failed Supabase requests in the passing run. Git history and browser bundles were scanned for credential patterns and private source files. |

```powershell
npm.cmd test
npx.cmd --no-install tsc --noEmit
npm.cmd exec -- tsx --test tests/backend/agent.test.ts tests/backend/experiments.test.ts tests/backend/whatif_limits.test.ts
node tests/backend/postgres.mjs "C:\private\campusfest-historical-csvs"
npx.cmd deno check supabase/functions/copilot/index.ts
```

The PostgreSQL harness creates an isolated local database and does not change a linked project. Implementation notes are in [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md). The supplied [backend audit](docs/AUDIT_FINDINGS.md) and [original integration notes](docs/INTEGRATION.md) record handoff context. This README describes the deployed behavior.

## 17. Known Limitations

| Limitation | Impact and next step |
| --- | --- |
| Synthetic, bounded historical dataset | Results describe the supplied case baseline. Validate logging and reconcile consented live check-ins before drawing real-world conclusions. |
| Missing demographic and institution attributes | Historical audience mix is unavailable. Collect only consented, necessary cohort attributes for the new event. |
| First-touch attribution | Channel metrics identify one credited source. Use holdouts, matched cohorts and consistent tracking to estimate incremental effects. |
| Audience overlap and unique reach | Platform totals can contain repeat exposure across channels. Use privacy-preserving deduplication and publish ranges when coverage is incomplete. |
| Forecasts and pilot performance | Delhi conversion, reach, lift and resource assumptions remain unvalidated. Refresh projections with small pilots and explicit uncertainty bands. |
| Venue capacity | Check-ins record arrivals and no exits. The proposed 3,500 simultaneous and 7,000 two-day limits need venue approval and entry/exit telemetry. |
| Marketing costs versus event economics | CPA excludes artist and production costs where sponsored, plus other operational spend. Track reconciled event costs and funding separately. |
| Gemini rate limits and availability | Provider failures can delay or interrupt chat. The deployed alternate and controlled error state preserve dashboard access. Monitor latency, quota and the quality of tool use. |
| Free-tier infrastructure | Usage, request sizes and runtime capacity are bounded. The historical import needed staging. Review limits, monitoring and load before wider rollout. |
| Anonymous sessions | Clearing browser data, using another browser, or losing the session can lose access to working records. Add account linking and recovery for team use. |
| MVP operating model | Observation entry is manual and the product has no full CRM, live entry control, team RBAC or enterprise audit workflow. Add these only after validating adoption and operational needs. |

## 18. Future Scope

1. **Instrument the pilots.** Capture source tags, group-order invitations, RSVPs and verified check-ins with a consented deduplicated identity. Add attendance reconciliation by campaign and day.
2. **Connect execution data.** Add authorized CRM and ticketing integration, monitored imports and weekly cohort analysis. Preserve source and timestamp lineage.
3. **Improve experimentation.** Add allocation to test arms, exposure logs, minimum detectable effect planning and uncertainty intervals. Measure incremental CPA before broader budget shifts.
4. **Improve attribution and operations.** Add cross-channel deduplication, approved capacity telemetry, persistent team accounts and role-based approvals once operating needs justify them.

## 19. Conclusion

CampusFest Growth OS makes the transition from a growth proposal to an operating decision explicit. The team can inspect the 2025 baseline, see what must change to achieve 4,000 or 6,000 attendees, and decide which campaigns earn further spend. The dashboard keeps forecasts separate from verified data, the experiment center makes the decision gates measurable, and the Copilot turns evidence into proposals that a person can approve and follow through.
