# Festival Funnel Studio

Create a full-stack TypeScript React Tailwind shadcn/ui application named "CampusFest Growth OS" for a RISA Labs Growth APM case study. Initial milestone: polished functional application shell and interactive planning dashboard, DO NOT invent historical actual metrics or claim any database imported. Branding: premium institutional navy #14243b, gold #b18b39, white, near-black, airy spacious cards, compact data tables, accessible contrast, highly polished enterprise UI. Responsive desktop-first with sidebar, top bar, global mode selector for Historical CampusFest 2025 (no data imported yet, show honest empty state and upload prompt) and New Delhi Festival Planning (clearly labeled assumptions). Sections/routes: Executive Overview, Funnel & Audience Analytics, Campaigns, Experiment Decision Center, Budget & Scenario Planner, Task Manager, AI Growth Copilot (initially clearly marked integration pending; do not fake working AI). Planning assumptions: 8 weeks marketing, 2-day festival, marketing budget INR 300000, 4000 base attendance, 6000 stretch, base reach 140000 registrations 7460, stretch reach 180000 registrations 11250, peak venue capacity 3500, two-day estimated maximum 7000 subject to turnover, 20 core staff, 100 ambassadors, 50+ institutions. Five proposed campaigns: Discounted large-group passes allocation INR 85000 net incremental attendance +700 RICE 297.5; Inter-college showdown INR 75000 +480 RICE 192; Sponsor-backed national star INR 40000 +380 RICE 68.4 (conditional sponsorship and venue approval); School-to-campus morning INR 35000 +270 RICE 63; Comedy and food trail INR 25000 +170 RICE 51. Reserve INR 40000. Interpret +2000 sum as stretch upside *conditional* on all five initiatives succeeding, and avoid reporting as confirmed attainment or adding uplift twice. Caution ₹300k budget encompasses the entire plan; base-case funding attribution is not fully established. Ensure the planner makes assumptions explicit. Campaigns page with plans and edit dialogs (local client state okay for shell only, label temporary), focus on useful functional affordances, route navigation, accessible tables, sorting/filtering where possible, and polished empty state for historical. Experiment page show *configured* thresholds from case, not actual observed results: group passes W2 scale lift >=15% AND cost/extra seat <=40; showdown W2 >=30 teams; star W3 >=25% RSVP uplift AND sponsorship and entry approvals; school morning W3 >=100 confirmed seats with consent; comedy W6 >=120 RSVPs AND <=35 cost/RSVP. Only show decision state if observations exist; no fabricated experiment results. Task page initially empty but allow add/update tasks locally and note persistence pending database. AI page must honestly indicate no integration yet; illustrate suggested questions without fake answers. Use reusable typed data contracts and a consistent shared metric engine design to prepare for next milestone Supabase PostgreSQL and original XLSX import. No auto deployment. Build attractive chart components and good interactions without inventing historical evidence. User's uploaded PowerPoint is reference: target segmentation School 25%, College 45%, young pros 20%, working adults 7%, mature adults 3%; segment priorities college highest; school/young pros high. User can continue data integration later.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f4ae79f3-6ba9-4b4f-8900-d81fe1ed28a7).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
