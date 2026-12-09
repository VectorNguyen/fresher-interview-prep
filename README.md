<div align="center">

# 🎤 DevMock

### Practice your first tech interview out loud, against the clock.

**A web app for IT intern and fresher candidates to rehearse technical interviews: pick a track and skills, answer each question by voice or text under a real time limit, study with hints and model answers in Practice mode, or take a strict Exam that is scored out of 100.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://fresher-interview-prep.vercel.app)
[![React](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_+_RLS-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![Gemini](https://img.shields.io/badge/Gemini-server_only-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev)

[**Try it**](https://fresher-interview-prep.vercel.app) · [Features](#-what-it-does) · [How it was built](#-how-it-was-built) · [What the tests caught](#-what-the-tests-caught) · [How it works](#-how-it-works) · [Run it locally](#-getting-started)

[Spec](docs/specs/spec-13-v2.md) · [Plan](docs/plans/spec-13-v2-implementation-plan.md) · [AI log](docs/ai-log.md) · [Demo script](docs/demo-guide.md)

</div>

---

## 💡 The problem

Students preparing for their first intern or fresher interview keep hitting the same three walls:

- **Scattered material.** It is hard to collect focused questions for one track and one skill set.
- **No feedback loop.** Reading questions silently feels fine until you have to explain a concept out loud with a clock running.
- **No sense of progress.** Study sessions leave no record, so you never see which points you keep missing.

**DevMock turns that into a timed practice room** with instant feedback and a history you can track.

---

## 🎮 Try it in a minute

1. Open the [**Live Demo**](https://fresher-interview-prep.vercel.app) in Chrome or Edge and sign in with email.
2. Choose **Frontend · Intern · Practice · 60 seconds** and press start.
3. After `3–2–1`, answer out loud (or type), then open the model answer.
4. Run an **Exam** session and look at the `/100` report and the progress chart in History.

---

## ✨ What it does

<table>
  <tr>
    <td width="33%" align="center"><b>Pick track, skills &amp; timer</b><br/><img src="reviews/v3-issue-80/setup-1440.png" width="100%" alt="Interview session setup screen" /></td>
    <td width="33%" align="center"><b>Practice: hint &amp; full answer side by side</b><br/><img src="reviews/v3-issue-79/practice-recording-1440.png" width="100%" alt="Practice room" /></td>
    <td width="33%" align="center"><b><code>/100</code> report &amp; key points</b><br/><img src="reviews/v3-issue-80/report-1440.png" width="100%" alt="Interview report" /></td>
  </tr>
</table>

### 1. A session that fits your target job
- 5 tracks (Frontend, Backend, Fullstack, Mobile, DevOps), 2 levels (Intern, Fresher), 12 core skills plus your own (for example `Flutter`, `Kotlin`, `GraphQL`; AI writes those questions and labels them).
- Vietnamese or English, and 30 / 45 / 60 seconds per question.

### 2. Real time pressure
- A `3–2–1` countdown starts voice recording automatically; no microphone means you simply type.
- A read-aloud 🔊 button on every question.

### 3. Practice and Exam are really different
- **Practice:** Show Hint and Show Detailed Answer right next to each other, and a pause button for calm study.
- **Exam:** no hints, no answers, no pause, no scores until the end, enforced by the server, not just hidden in the UI.

### 4. A report you can act on
- A score out of 100 with **covered** vs **missed** points, each quoted word for word from what you actually said.
- The model answer for every question, and a chart of your Exam scores over time.

---

## 🛠️ How it was built

Letting AI build in one long chat quickly leads to forgotten decisions, silent guesses and features nobody asked for. I worked **spec-first**: I wrote the specs and boundaries, AI implemented one scoped task per clean session, and I reviewed every change before merging.

| Step | What happened | Output |
|---|---|---|
| **1. Discover** | Listed what fresher candidates struggle with, settled the two audiences of each mode, and wrote down what is out of scope. | Goals and anti-goals in the spec |
| **2. Spec** | Wrote the spec with user stories, Practice vs Exam rules, the 18-point rubric and its conversion to 100, and acceptance criteria; versioned from V1 to V3. | [`docs/specs/`](docs/specs/) |
| **3. Design** | Prototyped screens, then audited the drafts against the spec and removed every widget nobody asked for. | [UI gap audit](docs/stitch-gap-report.md) |
| **4. Plan** | Broke the work into scoped issues with dependencies and evidence to collect. | [`docs/plans/`](docs/plans/) |
| **5. Build** | One issue per clean AI session, one PR each, with project rules in [`AGENTS.md`](AGENTS.md) and a running [AI log](docs/ai-log.md). | Pull requests |
| **6. Verify** | Unit, API, row-level-security and end-to-end tests, plus a grading eval set; every change reviewed in a separate session. | [`tests/`](tests/) |
| **7. Use it and cut** | Took the sessions myself as a candidate and removed what hurt focus, including a 3D interviewer and video backdrops. | V3 timed room |

### Who did what

| I decided | AI executed |
|---|---|
| Target users, Practice vs Exam rules, rubric thresholds and out-of-scope limits | Proposed 2–3 options with trade-offs while drafting the spec |
| Audited UI drafts against the spec and cut unrequested additions | Implemented scoped issues in clean sessions, then cross-reviewed in separate sessions |
| Tested as a real candidate and cut the 3D and video experiments | Wrote unit, API, RLS and end-to-end tests and produced review screenshots |

> I later turned this way of working into a reusable template for building apps with AI: [spec-first-template](https://github.com/VectorNguyen/spec-first-template).

---

## 🐞 What the tests caught

| Check | Real issue it caught | Fix |
|---|---|---|
| Security and RLS audit (PR #91) | Exam mode could leak hints or model answers if they were only hidden on the client | Server-side `403` guards plus Supabase row-level security |
| Live audio testing (PR #93) | The browser voice read Vietnamese questions with a foreign accent | Switched to neural text-to-speech and guarded against broken voices |
| Testing as a candidate (PR #92–#97) | The 3D avatar and video room looked uncanny and slowed study down | Removed them and rebuilt a clean timed room |
| UI audit against the spec | Generated drafts added widgets outside the MVP | Logged and removed every extra element before coding |

---

## 🧠 How it works

```mermaid
flowchart LR
  U["Candidate<br/>(browser)"] -->|"voice / text answer"| FE["React SPA<br/>(Vite)"]
  FE -->|"JWT"| API["Vercel Functions<br/>api/sessions/*"]
  API -->|"questions, grading,<br/>transcription"| G["Gemini<br/>(server only)"]
  API --> DB[("Supabase Postgres<br/>+ row-level security")]
  FE -->|"sign-in"| AUTH["Supabase Auth"]
```

- **AI stays on the server.** Gemini is called only inside Vercel serverless functions; the browser bundle has no AI key.
- **Exam integrity in the data layer.** The API returns `403` for hints and answers during an Exam, and row-level security blocks direct reads.
- **Grounded feedback.** Every quote in the report is checked against the candidate's submitted text, so the feedback cannot invent what you said.
- **Fair timing.** The server records when each question started, so reloading the page never adds time.

---

## 🧰 Tech stack

| Area | Tools |
|---|---|
| App | React 19, React Router 7, TypeScript, Vite 6, Tailwind CSS 3, Zod |
| Back end | Vercel serverless functions (`api/`) |
| Data and auth | Supabase (Auth, Postgres, row-level security) |
| AI | Google Gemini (`@google/genai`): question generation, grading, transcription, text to speech |
| Quality | Vitest, Playwright, ESLint, a grading eval set |

---

## ✅ Testing

| Kind | What it covers |
|---|---|
| **Unit and API** (Vitest) | Session lifecycle, timed answers, grading service, prompt building, handlers (Gemini mocked) |
| **Row-level security** | Candidates can read only their own sessions; Exam answers stay hidden |
| **End-to-end** (Playwright) | Sign-in, setup, the timed room, Practice and Exam flows, report and history |
| **Eval** | Grading quality on a fixed set of answers |

---

## 🚀 Getting started

**Prerequisites:** Node.js 20+, a Supabase project, a Gemini API key.

```bash
git clone https://github.com/VectorNguyen/fresher-interview-prep.git
cd fresher-interview-prep
npm install
cp .env.example .env     # fill in the values below
npm run dev              # front end; use `vercel dev` to run the api/ functions too
```

| Variable | Where it is used |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Browser (public) |
| `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Server only; never prefix with `VITE_` |

```bash
npm run lint && npm run typecheck:api
npm test              # unit and API tests
npm run test:rls      # row-level security
npm run test:e2e      # Playwright
npm run build
```

---

## 🧭 Known limits & next steps

- **No outside users yet.** So far only I have used it as a candidate; it still needs a real cohort of students.
- **Voice depends on the browser.** Speech-to-text works best in Chrome or Edge with a microphone; otherwise candidates type.
- **Free-tier AI limits.** Grading and read-aloud use the Gemini free tier, so heavy bursts can hit rate limits.
- **Passing the spec is not enough.** The 3D interviewer met its criteria but hurt focus in real use; cutting it made the app better.

---

## 👤 Author

**Vector Nguyen** · [@VectorNguyen](https://github.com/VectorNguyen). Built for IT students preparing for their first intern and fresher interviews.
