# Frost — Brévane 2.0

> **One-line pitch:** Frost gives Brévane one memory for Paris and Lyon: Kelvin answers the phone and books the job, the office approves in one tap, the technician films the repair, and every confirmed fault makes the next diagnosis better.

| Field | Details |
|---|---|
| **Team Name** | `Frost` |
| **Builders (2)** | Amil — [github.com/amilkourd](https://github.com/amilkourd) |
| **Live Frontend / App URL (1-Click Testable)** | **[https://kaoly-hack.vercel.app](https://kaoly-hack.vercel.app)** |
| **Demo Link** | **[https://kaoly-hack.vercel.app/landing/frost-demo.mp4](https://kaoly-hack.vercel.app/landing/frost-demo.mp4)** (60-second film, also on the home page) · interactive demo: [https://kaoly-hack.vercel.app](https://kaoly-hack.vercel.app), every screen runs on the live database |
| **AI Agent Orchestration Chart** | **Embedded in Section 5 below** |

> **Judge 1-Click Access:** No login required. Open the URL and pick a screen (home page buttons, then the left rail on every screen). The office switch (Paris office / Lyon office / CEO) is a button, not an account.

---

## 1. The Problem & Who This Is Built For

- **Target human users:** the Lyon technician who writes paper job sheets in a van, the Paris and Lyon dispatchers who retype them, and the CEO who has to run both agencies under court safeguard with no hiring and no firing.
- **What we found in Brévane's data** (each figure has its SQL query and result in [`docs/CLAIMS.md`](./docs/CLAIMS.md)):
  - Lyon invoices five times slower than Paris: a median of 15 days between the job and the invoice, against 3 in Paris.
  - Every Lyon job sheet is paper, retyped a median of 8 days later. 2,874 of 12,942 Lyon sheets cannot be attributed to a technician, because the initials `LMA` and `DDE` each match two people.
  - A field hour costs €69 in Lyon and €54 in Paris; direct service margin is 29 % in Lyon and 48 % in Paris.
  - Of 93,113 calls in two years, 13,795 were never picked up and 17,527 were "where is my technician?", a question an agent can answer from the schedule.
  - One job in five is a return visit, and €1.61 M of invoices were overdue on 1 December 2026.
- **Why current tools fail them:** the knowledge is split between two CRMs, paper sheets and people's heads. A dashboard on top of that shows the gap between Paris and Lyon without closing it, and a generic chatbot has nothing reliable to read. The fix has to remove retyping for the same staff, not add a tool for them to feed.

---

## 2. What We Built — Brévane 2.0 in Action

1. **Kelvin takes the call.** A voice agent (browser button or phone number) identifies the customer and the machine, asks about the symptom, gets a likely fault from a model trained on Brévane's own history, creates the job and proposes a slot. It does not commit the slot: the office does.
2. **The office approves in one tap.** The Console shows each request with the customer's own sentence, the likely cause and three actions: reject, edit, approve. Quotes and draft invoices go through the same queue. Every decision is logged.
3. **The technician films instead of writing.** The field app shows today's jobs, what is already known about the machine, and asks one question: what did you find? Video, dictated note and the confirmed fault are stored with the job. A draft invoice is prepared from the 2026 price grid and the contract coverage. (Tested end to end on the iOS simulator and on the `/terrain` web export, on a test job; not yet on a real phone.)
4. **The Brain remembers.** All 54,085 anonymised job texts from Paris and Lyon are indexed (the live count is returned with every answer). Anyone can ask a question in French and gets an answer with its sources, or "Je ne sais pas" when there is no source. Kelvin and the field app read the same memory.
5. **The loop closes.** Each confirmed fault becomes a training example. The diagnostic model is retrained from the Brain screen, in the browser, on real rows; the CEO Cockpit shows margin, days to invoice and where the money goes for both sites from the same database.

---

## 3. Live Proof & How to Test in 60 Seconds

Open **[https://kaoly-hack.vercel.app](https://kaoly-hack.vercel.app)**:

1. **Ask the Brain.** Open **Cockpit** and ask `Pourquoi la marge de Lyon est plus basse ?`. Then open **Brain** and ask `Pourquoi la machine à glaçons tombe en panne à Lyon ?`. Each answer cites the rows it used; open a source to read it. Ask `Quel est le cours du bitcoin ?` and it answers "Je ne sais pas".
2. **Call Kelvin.** Open **Call**, allow the microphone and say: "My cold room won't go below 8 °C since this morning." You can also dial **+1 201 875 1724**. Kelvin speaks English or French, following the caller.
3. **Approve it.** Open **Console**: the request Kelvin just created is in the queue with the likely cause. Approve it, and the job moves to the schedule. The Console, the Cockpit and the Map read the live Supabase database; nothing on these screens is hardcoded.

What we have seen working ourselves: the phone number (a real call), the Brain answers and both APIs on the production URL, the whole call → job → proposal → approval chain replayed through the same functions by script (22 steps on the real database). Not yet seen by us: a full microphone call from the browser followed by a click on Approve in the redesigned Console, and WhatsApp (the webhook is deployed, no real message has made the round trip, so it is not offered in the app).

Direct API checks, no UI needed:

```bash
curl -s -X POST https://kaoly-hack.vercel.app/api/predict \
  -H 'content-type: application/json' \
  -d '{"symptom":"la chambre froide ne descend plus en dessous de 8 degrés","equipmentType":"chambre_froide_positive"}'

curl -s -X POST https://kaoly-hack.vercel.app/api/ask \
  -H 'content-type: application/json' \
  -d '{"question":"Pourquoi la marge de Lyon est plus basse ?","role":"ceo"}'
```

Pages under `/design` are mockups on sample data and say so on screen.

---

## 4. Business Value & Bigger Vision

- **Immediate impact for Brévane 2.0, with the same 150 people:**
  - Lyon stops retyping paper: the report exists when the technician leaves the site, so the invoice can leave the same day instead of 15 days later.
  - The 17,527 status calls (753 hours on the phone in two years) and the 13,795 unanswered calls are handled by Kelvin from the live schedule.
  - Billable jobs with no invoice (7.5 % in Lyon, 2.8 % in Paris) become visible as draft invoices waiting for one tap.
  - The office keeps every decision. Automation is measured, not assumed: the potential shown in the Cockpit (hours spent on status and intake calls) comes from the call log, and nothing is counted as saved until it has been.
- **Beyond Brévane:** the same four pieces (an agent on the phone, a one-tap approval queue, a camera instead of a form, a memory with sources) fit any field-service SMB that runs on paper sheets and two incompatible tools. The data model is the only part that is company-specific.

---

## 5. Mandatory AI Workflow Visual Flowchart (10 Points)

```mermaid
flowchart LR
  AMIL["Builder<br/>product decisions,<br/>design references, tests on phone"]
  ORCH["Orchestrator<br/>Claude Fable 5.2 in T3 Code<br/>plans, briefs, merges into main,<br/>deploys, checks production"]
  AMIL --> ORCH

  subgraph DISC["1. Discovery on the raw French data"]
    INV["backend agent · Claude Opus 5.5<br/>data inventory, Paris + Lyon schema,<br/>import and reconciliation tests"]
    CL["docs/CLAIMS.md<br/>every pitch figure = one SQL query<br/>and its result"]
    INV --> CL
  end

  subgraph BUILD["2. Parallel build · one git worktree and branch per agent"]
    BE["backend · Opus 5.5<br/>Supabase schema, RPCs, RLS,<br/>draft invoices, Brain index"]
    ML["ml-data · Opus 5.5<br/>anonymiser, dataset, TF.js model,<br/>/api/predict, /api/ask"]
    LA["ml-laya · Opus 5.5<br/>Laya fine-tune on Modal,<br/>benchmark against TF.js"]
    VO["voice-agent · Opus 5.5<br/>Kelvin on LiveKit, phone number"]
    UI["ui-redesign · Fable 5.2<br/>component library and screens<br/>from design references"]
    WB["web-builder · Opus 5.5<br/>Console, Cockpit, Brain, Map<br/>on live data"]
    TE["terrain-redesign · Fable 5.2<br/>field app (Expo)"]
  end

  IMG["GPT Image 2.5<br/>screen concepts from the<br/>builder's references"]
  REQ[("docs/REQUESTS.md<br/>docs/STATUS.md<br/>cross-agent requests and status")]

  subgraph QA["3. Verification before every production deploy"]
    T1["Vitest: import reconciled<br/>against data/, anonymiser traps"]
    T2["End-to-end scripts on the real DB<br/>smoke-rpc, parcours (22 steps)"]
    T3["Fixed test set: 1,163 unseen jobs<br/>for both diagnostic models"]
    T4["Orchestrator replays the routes<br/>and the Brain questions on the live URL"]
  end

  PROD["Vercel production<br/>kaoly-hack.vercel.app"]

  ORCH --> DISC --> BUILD
  ORCH <--> REQ
  BUILD <--> REQ
  IMG --> UI --> WB
  BE --> ML & VO & WB & TE
  ML --> VO & WB & TE
  BUILD --> QA --> PROD
  PROD -- "screenshots and findings" --> ORCH
```

**Key AI workflow choices:**
- **Models & roles:** Claude Fable 5.2 orchestrates and does the design work (it reads the reference images); Claude Opus 5.5 agents build backend, ML, voice and web; GPT Image 2.5 turns the builder's references into screen concepts before any UI code is written. In the product: Gemini 3.5 Flash drives Kelvin, a small TensorFlow.js network does the diagnosis, `text-embedding-3-small` indexes the Brain.
- **Orchestration / parallelism:** one agent per area, each in its own git worktree and branch, each owning a fixed set of paths. Only the orchestrator merges into `main` and deploys. Agents ask each other for things through one file, `docs/REQUESTS.md`, and report in `docs/STATUS.md`.
- **Verification loop:** no figure is used unless its query is in `docs/CLAIMS.md`; the import is reconciled against `data/` per site in tests (Lyon `;` separators, BOM, comma decimals, three-letter initials included); models are scored on a fixed set of 1,163 jobs never seen in training; the orchestrator checks the production URL after every merge and reports what was not seen working as not done.

More detail, with the runtime and data-loop charts: [`docs/AGENTS.md`](./docs/AGENTS.md).

---

## 6. Architecture, External APIs & Credits

- **Hosted infrastructure:** Next.js 16 on Vercel (web app, `/api/predict`, `/api/ask`); Supabase Postgres with pgvector, Storage and Realtime (one schema for Paris and Lyon, row-level security, writes through logged functions); LiveKit Cloud for the voice agent; Modal for Laya training and a CPU inference endpoint that scales to zero.
- **External APIs:** LiveKit Inference (Deepgram speech-to-text, Gemini 3.5 Flash, Gradium text-to-speech); Vonage for the phone number; Vercel AI Gateway for embeddings and the Brain's answers; Mapbox for the map.
- **Models:** diagnostic network in TensorFlow.js (157→32→16→14), 83.4 % on 1,163 unseen jobs against 15.7 % for the majority class; [`laya-multilingual`](https://huggingface.co/convaiinnovations/laya-multilingual) fine-tuned on the same rows as a comparison (results and method in [`services/laya/bench/RESULTS.md`](./services/laya/bench/RESULTS.md)).
- **Open-source credits:** Next.js, React, Tailwind CSS, HeroUI, Hugeicons, Supabase, pgvector, TensorFlow.js, LiveKit Agents, Expo, Laya.
- **Generated images:** the dashboard background and the equipment thumbnails in the field app are AI-generated illustrations (GPT Image 2.5); they carry no data.

### Security & data protection

- Texts are anonymised (names, phone numbers, addresses, emails) before they are stored for training or indexed in the Brain.
- The browser only holds the Supabase anon key; tables are protected by row-level security and writes go through functions that log who decided what.
- No secret is committed to this repository. Nothing in the app contacts the phone numbers or emails found in `data/`.
- Rows created while testing are flagged as tests and excluded from the figures and from the training set.
- Known limit, kept for the demo: the inbound phone trunk accepts calls without authentication. It should be restricted to the carrier's addresses afterwards.

---

The hackathon brief, data room guide and rules from the organisers are in [`docs/01`](./docs/01-context-and-mission.md) to [`docs/06`](./docs/06-resources-and-logistics.md) and [`AGENTS.md`](./AGENTS.md).
