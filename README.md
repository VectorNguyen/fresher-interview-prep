<div align="center">

# DevMock — Technical Interview Prep for IT Interns & Freshers

[![Live Demo](https://img.shields.io/badge/Try_Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://fresher-interview-prep.vercel.app)

[Why I Built It](#why-i-built-it) · [Features & Screenshots](#features--screenshots) · [How It Was Built](#how-it-was-built) · [What Evidence Caught](#what-evidence-caught) · [Lessons & Honest Notes](#lessons--honest-notes) · [AI Log](docs/ai-log.md)

</div>

> **TL;DR:** **DevMock** helps CS/IT students practice technical interviews for Intern and Fresher roles under realistic time limits, with side-by-side hints & model answers in Practice mode, strict Exam scoring out of `/100`, and verbatim citation feedback. Built with React, TypeScript, Tailwind CSS, Supabase (Auth, Postgres, RLS), Vercel Serverless Functions, and Gemini API following my [Spec-Driven + Human-in-the-Loop AI workflow](https://github.com/VectorNguyen#-how-i-build).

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

DevMock was developed through a phase-by-phase prompt playbook ([`Bộ prompt SPEC-13 – Ứng dụng luyện phỏng vấn.md`](Bộ%20prompt%20SPEC-13%20–%20Ứng%20dụng%20luyện%20phỏng%20vấn.md)) with strict project rules ([`AGENTS.md`](AGENTS.md)) and an auditable collaboration log ([`docs/ai-log.md`](docs/ai-log.md)).

### My Role vs. AI

| What I decided (Orchestrator) | What AI executed |
|---|---|
| Target users, Practice vs. Exam rules, rubric thresholds, and *out-of-scope* boundaries | Proposed 2–3 options with trade-offs during discovery & spec drafting |
| Audited UI drafts against the spec and cut unrequested additions ([gap report](docs/stitch-gap-report.md)) | Implemented scoped issues in clean sessions, then cross-reviewed in separate sessions |
| Tested live sessions as a candidate and **cut distracting 3D/video experiments** back to a clean timed room | Wrote unit, API, and E2E tests and generated review artifacts |

### Key Project-Specific Decisions

- **Server-only AI boundary:** Gemini API is called exclusively inside Vercel Serverless Functions (`api/`) — zero API keys or AI calls in the frontend bundle.
- **Exam integrity enforced at the data layer:** Exam mode does not merely hide hints in the UI — the API returns `403` and Supabase Row Level Security (RLS) restricts access so reference answers cannot be leaked mid-exam.
- **Verbatim citation verification:** Grading output is validated against the candidate's actual submitted text so feedback quotes what the user truly said instead of hallucinating strengths.

---

## What Evidence Caught

| Verification Check | Real Issue Caught | Fix |
|---|---|---|
| Security & RLS review | Exam mode could potentially fetch hints/model answers if only gated on the client | Enforced server-side `403` guards + Supabase RLS policies |
| Self-testing as a candidate | Earlier 3D avatar and video-backdrop room prototypes looked uncanny and slowed down the study loop | Removed all 3D/video clutter; rebuilt a clean timed room with side-by-side Hint & Detailed Answer buttons |
| Browser compatibility check | Web Speech API voice input fails or is unavailable on non-Chromium browsers / devices without mics | Added automatic graceful fallback to text input so sessions never block |
| UI gap audit against spec | Early generated UI drafts added unrequested dashboard widgets outside MVP scope | Logged and removed every extra element in [`docs/stitch-gap-report.md`](docs/stitch-gap-report.md) before coding |

---

## Lessons & Honest Notes

- **Passing the spec isn't enough:** Flashy visual ideas (3D interviewer scenes) passed every functional test, yet actually using the app as a student proved they hurt focus. Cutting them back to a fast, clean room made the product far better.
- **Known limitations:**
  - Browser voice-to-text (`Web Speech API`) works best on desktop/Android Chromium browsers; Safari and devices without mic permissions automatically fall back to typing.
  - AI grading and TTS depend on Gemini API free-tier quotas, so burst traffic can hit rate limits.
  - Final production acceptance sign-off on the latest V3 release is tracked in the repo's open acceptance issue.

---

<details>
<summary><b>Tech Stack · Run Locally · Tests</b></summary>

<br/>

**Tech Stack:** React 19, Vite, TypeScript, Tailwind CSS, Supabase (Auth, PostgreSQL, Row Level Security), Vercel Serverless Functions (Node.js), Gemini API, Vitest, Testing Library, Playwright.

**Environment variables:** Copy `.env.example` to `.env` and fill in your Supabase public keys (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) and server-only secrets (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`). Never expose secrets with the `VITE_` prefix.

```bash
npm install
npm run dev              # start Vite frontend (or `vercel dev` for full API routes)

npm run typecheck        # TypeScript check
npm test                 # Vitest unit & API tests (Gemini mocked in test suite)
npm run build            # production build check
```

**Project docs:** [`AGENTS.md`](AGENTS.md) · [`docs/specs/spec-13-v2.md`](docs/specs/spec-13-v2.md) · [`docs/plans/spec-13-v2-implementation-plan.md`](docs/plans/spec-13-v2-implementation-plan.md) · [`docs/ai-log.md`](docs/ai-log.md)

</details>

---

**Author:** Vector Nguyen ([@VectorNguyen](https://github.com/VectorNguyen)) · built for IT students preparing for Intern & Fresher interviews.
