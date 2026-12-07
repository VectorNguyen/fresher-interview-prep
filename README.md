<div align="center">

# DevMock — Technical Interview Prep for IT Interns & Freshers

[![Live Demo](https://img.shields.io/badge/Try_Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://fresher-interview-prep.vercel.app)

[Why I Built It](#why-i-built-it) · [Features & Screenshots](#features--screenshots) · [How It Was Built](#how-it-was-built) · [What Evidence Caught](#what-evidence-caught) · [Limitations & Honest Notes](#limitations--honest-notes) · [AI Log](docs/ai-log.md)

</div>

> **TL;DR:** **DevMock** is a web app that helps IT Intern and Fresher candidates practice technical interviews under real time limits, with side-by-side hints & model answers in Practice mode and strict `/100` scoring in Exam mode. Built with **Human-in-the-Loop SDLC** and AI — I write the specs, define the boundaries, and approve every change while AI handles implementation and testing.

---

## Why I Built It

Students preparing for their first Intern or Fresher technical interviews consistently run into three problems:

- **Scattered prep material:** hard to assemble focused questions that match a specific track and skill stack.
- **No feedback loop:** silently reading questions creates false confidence until you have to explain concepts out loud against a clock.
- **No visibility into progress:** study sessions go unrecorded, making it unclear which points you covered and which gaps keep repeating.

---

## Features & Screenshots

- **Flexible session setup:** 5 tracks (*Frontend, Backend, Fullstack, Mobile, DevOps*), 2 levels (*Intern / Fresher*), 12 core skills plus custom skills (`Flutter`, `Kotlin`, `GraphQL`), bilingual (*Vietnamese / English*), and per-question timers (`30 / 45 / 60s`).
- **Realistic timed practice:** `3 – 2 – 1` countdown starts automatic voice recording (with instant typing fallback if no mic is available) plus a **read-aloud 🔊** button on every question.
- **Practice vs. Exam separation:**
  - **Practice mode:** side-by-side **Show Hint** and **Show Detailed Answer** buttons available right before answering, plus timer pause for low-pressure study.
  - **Exam mode:** hides all hints and model answers throughout the session and enforces strict timing for honest evaluation.
- **Actionable `/100` report & history:** breaks down **✔ Covered** vs. **✘ Missed** points with verbatim quotes from your answer, shows the model answer for every question, and charts progress across **Exam** sessions.

<table>
  <tr>
    <td width="33%" align="center">
      <b>Pick track, skills &amp; timer</b><br/>
      <img src="reviews/v3-issue-80/setup-1440.png" width="100%" alt="Interview session setup screen" />
    </td>
    <td width="33%" align="center">
      <b>Practice: Side-by-side Hint &amp; Full Answer</b><br/>
      <img src="reviews/v3-issue-79/practice-recording-1440.png" width="100%" alt="DevMock practice room screen" />
    </td>
    <td width="33%" align="center">
      <b>`/100` Report &amp; key-point breakdown</b><br/>
      <img src="reviews/v3-issue-80/report-1440.png" width="100%" alt="Detailed interview report screen" />
    </td>
  </tr>
</table>

---

## How It Was Built

Letting AI build inside a single long chat thread quickly leads to forgotten decisions, silent guesses, and unrequested scope creep. Instead, I acted as **Orchestrator** — keeping specs and plans on disk, handing one scoped task per clean session, and reviewing every change independently before merging.

DevMock followed a phase-by-phase prompt playbook ([`prompt playbook`](Bộ%20prompt%20SPEC-13%20–%20Ứng%20dụng%20luyện%20phỏng%20vấn.md)) with explicit project rules ([`AGENTS.md`](AGENTS.md)) and an auditable collaboration log ([`docs/ai-log.md`](docs/ai-log.md)).

### My Role vs. AI

| What I decided (Orchestrator) | What AI executed |
|---|---|
| Target users, Practice vs. Exam rules, rubric thresholds, and *out-of-scope* boundaries | Proposed 2–3 options with trade-offs during discovery & spec drafting |
| Audited early UI drafts against the spec and cut unrequested additions ([UI gap audit](docs/stitch-gap-report.md)) | Implemented scoped issues in clean sessions, then cross-reviewed in separate sessions |
| Tested live sessions as a candidate and **cut distracting 3D/video experiments** back to a clean timed room | Wrote unit, API, RLS, and E2E tests and generated review artifacts |

### Key Project-Specific Decisions

- **Server-only AI boundary:** Gemini API is called exclusively inside Vercel Serverless Functions (`api/`) — zero API keys or AI calls in the frontend bundle.
- **Exam integrity enforced at the data layer:** Exam mode does not merely hide hints in the UI — the API returns `403` and Supabase Row Level Security (RLS) restricts access so reference answers cannot be leaked mid-exam.
- **Verbatim citation verification:** Grading output is validated against the candidate's actual submitted text so feedback quotes what the user truly said instead of hallucinating strengths.

---

## What Evidence Caught

| Verification Check | Real Issue Caught | Fix |
|---|---|---|
| Security & RLS audit (`PR #91`) | Exam mode could leak hints or model answers if only hidden on the client | Enforced server-side `403` guards + Supabase RLS policies |
| Live audio testing (`PR #93`) | Browser speech synthesis fell back to a foreign accent on Vietnamese questions | Switched to neural TTS audio and guarded against broken Vietnamese voices |
| Self-testing as a candidate (`PR #92–#97`) | Earlier 3D avatar and video-backdrop room prototypes looked uncanny and slowed down the study loop | Removed all 3D/video clutter; rebuilt a clean timed room with side-by-side Hint & Detailed Answer buttons |
| Early UI audit against spec | Early generated UI drafts added unrequested widgets outside MVP scope | Logged and removed every extra element in the [UI gap audit](docs/stitch-gap-report.md) before coding |

---

## Limitations & Honest Notes

- **No external users yet:** So far, the app has only been tested by myself acting as a candidate — it has not yet been validated with a real cohort of external IT students.
- **Voice input depends on browser & mic:** Browser voice-to-text (`Web Speech API`) works best on Chromium/Edge with microphone permissions; when no mic is available or on unsupported browsers, candidates type their answers instead.
- **Free-tier AI quotas:** Grading and read-aloud TTS depend on Gemini API free-tier limits, so heavy burst traffic can hit rate limits.
- **Passing the spec isn't enough:** Visual experiments (3D interviewer scenes) met their technical criteria, yet actually using them proved they hurt study focus — cutting them back made the app noticeably better.

---

<details>
<summary><b>Tech Stack · Run Locally · Tests</b></summary>

<br/>

**Tech Stack (from `package.json`):** React 19, React Router 7, Vite 6, TypeScript 5.7, Tailwind CSS 3, Zod 4, Supabase (`@supabase/supabase-js` — Auth, PostgreSQL, Row Level Security), Vercel Serverless Functions (`api/`), Gemini API (`@google/genai`), Vitest 5, Playwright.

**Environment variables:** Copy `.env.example` to `.env` and fill in your Supabase public keys (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) and server-only secrets (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`). Never expose secrets with the `VITE_` prefix.

```bash
npm install
npm run dev              # start Vite frontend (use `vercel dev` to run api/ serverless routes locally)

npm run lint             # ESLint check
npm run typecheck:api    # TypeScript check for api/ serverless functions
npm test                 # Vitest unit & API tests (Gemini mocked in tests)
npm run test:rls         # Supabase Row Level Security tests
npm run test:e2e         # Playwright end-to-end tests
npm run build            # TypeScript build + Vite production bundle
```

**Project docs:** [`AGENTS.md`](AGENTS.md) · [`docs/specs/spec-13-v2.md`](docs/specs/spec-13-v2.md) · [`docs/plans/spec-13-v2-implementation-plan.md`](docs/plans/spec-13-v2-implementation-plan.md) · [`docs/ai-log.md`](docs/ai-log.md)

</details>

---

**Author:** Vector Nguyen ([@VectorNguyen](https://github.com/VectorNguyen)) · built for IT students preparing for Intern & Fresher interviews.
