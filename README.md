<div align="center">

# DevMock — Technical Interview Prep for IT Interns & Freshers

**A practical interview practice app for CS/IT students, built through a Human-in-the-Loop SDLC: the human acts as the Orchestrator, and AI executes tightly scoped tasks under clear guardrails.**

*The spec is the master map. Acceptance criteria are the yardstick. The human makes the call at every fork in the road.*

[![Live Demo](https://img.shields.io/badge/Try_Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://fresher-interview-prep.vercel.app)

[Problem & Vision](#why-i-built-devmock) · [Features & UI](#key-features--interface) · [Human-in-the-Loop SDLC](#how-i-work-with-ai-human-in-the-loop-sdlc) · [Phases & Prompts](#design--delivery-phases) · [AI Log](docs/ai-log.md)

</div>

---

## Why I Built DevMock

Computer science students preparing for their first Intern or Fresher technical interviews almost always hit the same three roadblocks:

1. **Not knowing what will be asked** — online prep material is scattered, making it hard to assemble a focused set of questions that actually matches their target role and skill stack.
2. **Practicing alone with no feedback** — silently reading questions and thinking *"I know this"* creates a false sense of confidence; once the clock is ticking and you have to explain it out loud, it falls apart.
3. **No visibility into progress or weak spots** — hours of studying go unrecorded, leaving no clear picture of which key points you nailed and which ones you missed.

**DevMock** was built to solve those exact three problems: giving Intern and Fresher candidates a focused space to **pick the exact skills they are interviewing for, practice answering out loud under a countdown timer, review concrete feedback alongside model answers, and track improvement across sessions.**

---

## Key Features & Interface

The interface is intentionally **minimal, bright, and distraction-free** so candidates can stay focused on the question and their explanation, across both desktop and mobile screens:

- **Flexible session setup:** choose from 5 tracks (*Frontend, Backend, Fullstack, Mobile, DevOps*), 2 levels (*Intern / Fresher*), 12 core skills (plus custom skills such as `Flutter`, `Kotlin`, or `GraphQL`), language (*Vietnamese / English*), and per-question time limits (`30 / 45 / 60 seconds`).
- **Realistic timed practice:** hit start and jump straight into the prompt — a **`3 – 2 – 1`** countdown kicks off automatic microphone recording for the chosen duration (falling back cleanly to typing if no mic is available), with a **read-aloud 🔊** button for every question.
- **Two distinct modes — Practice vs. Exam:**
  - **Practice mode:** built for fast, low-pressure learning — displays two side-by-side buttons **right before you answer**: **Show Hint** and **Show Detailed Answer**, with timer pause support whenever you need a moment to think.
  - **Exam mode:** simulates a real technical interview — hides all hints and reference answers throughout the session and enforces strict timing for an honest self-assessment.
- **Actionable study report:** scores each session out of `/100`, clearly separating **✔ Covered** vs. **✘ Missed** points, quoting directly from your own answer alongside the **model answer** for every question.
- **History & progress tracking:** saves every completed session and charts your score trend specifically for **Exam** runs.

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

## How I Work with AI (Human-in-the-Loop SDLC)

What matters most to me in this project is not just the finished app, but **how a human designs, orchestrates, and governs AI across the entire Software Development Lifecycle (SDLC)**.

### Why not just "chat in one long thread until the app is done"?

When AI works unguided in a single long conversation, three failure modes show up fast: it **forgets earlier decisions**, **fills in ambiguous requirements by guessing**, and **builds extra things nobody asked for**.

My fix is to **change roles**: I act as the **Orchestrator** — keeping the entire product map in clear written documents, while AI executes small, well-defined tasks under explicit rules.

```mermaid
flowchart TB
  subgraph H["👤 Human (Orchestrator)"]
    SPEC[("Master Map<br/>Rules · Spec · Plan")]
    GATE{"Review & Real Usage<br/>Does it meet the bar?"}
  end
  SPEC -- "break into scoped tasks<br/>with clear criteria" --> TASK["Task #N<br/>(self-contained)"]
  TASK -- "open fresh session" --> AI1["🤖 Builder AI<br/>implements within scope"]
  AI1 -- "open independent session" --> AI2["🔍 Reviewer AI<br/>catches gaps & edge cases"]
  AI2 -- "results + real screenshots" --> GATE
  GATE -- "pass → log decision,<br/>move to next task" --> SPEC
  GATE -- "needs fix → iterate" --> AI1
  FB["Self-testing as<br/>an actual candidate"] -- "refine spec<br/>& simplify" --> SPEC
```

### Three rules I kept throughout the project

| Rule | How I applied it in practice |
|---|---|
| **Lock the docs before building** | AI never jumps straight into implementation before we agree on who the user is, what problem we are solving, what is in scope, and what is explicitly *out of scope*. Every later change updates the spec first. |
| **One task per clean session; separate builder and reviewer** | No giant sprawling chat threads. Each task starts in a fresh session grounded in the source docs; once done, a **separate AI session** acts as a strict reviewer so the builder never grades its own homework. |
| **The human is the final gate** | *"Done"* is never accepted at face value. I run the real app end-to-end myself, verify critical flows, log what I changed or rejected in [`docs/ai-log.md`](docs/ai-log.md), and only then move forward. |

### Clear division of responsibility

| Human (Orchestrator) decides | AI executes & assists |
|---|---|
| Target users, real pain points, and strict *in-scope / out-of-scope* boundaries | Asks clarifying questions and proposes 2–3 options with trade-offs |
| Picks the right trade-off (simplicity vs. capability) at every decision point | Implements cleanly within the agreed task boundary |
| Approves every phase gate: Spec → UI → Plan → Backlog | Acts as an independent reviewer to surface blind spots and edge cases |
| Uses the live product firsthand and **cuts anything that adds friction** | Documents changes and gathers evidence for human sign-off |

---

## Design & Delivery Phases

The project follows a **phase-by-phase prompt playbook** ([`Bộ prompt SPEC-13 – Ứng dụng luyện phỏng vấn.md`](Bộ%20prompt%20SPEC-13%20–%20Ứng%20dụng%20luyện%20phỏng%20vấn.md)), where every stage has a concrete deliverable and a human approval gate before moving on:

| Phase | What I did at this stage | Deliverable |
|---|---|---|
| **1. Ground Rules & Charter** | Established project-wide rules on day one so every future AI session follows the same discipline (no unrequested features, no fake data in the app, every decision logged). | [`AGENTS.md`](AGENTS.md), [`docs/ai-log.md`](docs/ai-log.md) |
| **2. Brainstorming & Spec Design** | Had AI act as an analyst asking **one question at a time** with 2–3 options and trade-offs. I locked every rule myself: question selection, Practice vs. Exam separation, scoring rubrics, verbatim quoting rules, and the *Out of scope* list. | [`docs/specs/spec-13-interview-mvp.md`](docs/specs/spec-13-interview-mvp.md), [`docs/specs/spec-13-v2.md`](docs/specs/spec-13-v2.md) |
| **3. UI Drafting & Gap Audit** | Drafted the screens listed in the spec, then ran a strict back-check against the spec to flag **extra elements** (unrequested additions) and **missing elements** — cutting every extra piece before moving on. | [`docs/stitch-gap-report.md`](docs/stitch-gap-report.md), unified UI system |
| **4. Planning & Task Breakdown** | Turned the approved spec into a **walking-skeleton-first** roadmap, slicing the work into independent tasks with clear dependencies and done criteria. | [`docs/plans/`](docs/plans/spec-13-v2-implementation-plan.md), GitHub Issues backlog |
| **5. Build → Cross-Review → Accept Loop** | Handed one task at a time to a clean AI session; had AI highlight the most important parts for me to inspect; opened a second session for independent review; tested the live flow myself and logged every tweak before merging. | Focused Pull Requests, [`reviews/`](reviews/v3-final.md), [`docs/ai-log.md`](docs/ai-log.md) |
| **6. Evolving from Real Usage (V1 → V2 → Current)** | Each time I practiced on the live app as a candidate, I fed friction points back into the spec first: expanding the bilingual question bank, separating Practice and Exam, placing **Show Detailed Answer** next to **Show Hint**, and stripping away unnecessary clutter. | Live product at [Live Demo](https://fresher-interview-prep.vercel.app) |

---

## Biggest Lesson: Passing the Spec Doesn't Automatically Mean a Great Product

During development, some ideas sounded exciting on paper and AI implemented them faithfully to spec. Yet the moment **I sat down and used the app myself like a student preparing for an interview**, I realized that flashy extras were distracting and slowed down the actual study loop.

Because the workflow kept a **Human-in-the-Loop**, I could decisively cut the clutter and refocus on what truly helps a candidate: **get into a session fast, read or hear the question clearly, practice speaking against a timer, reveal a Hint or Full Answer side-by-side when stuck in Practice mode, and walk away with a clear report of what you nailed and what to fix.**

AI gives you speed, but **human spec design, disciplined review loops, and the willingness to simplify** are what turn that speed into a genuinely useful product.

---

### Project Trail in This Repo

- [`AGENTS.md`](AGENTS.md) — Project rules and guardrails for all AI sessions
- [`Bộ prompt SPEC-13 – Ứng dụng luyện phỏng vấn.md`](Bộ%20prompt%20SPEC-13%20–%20Ứng%20dụng%20luyện%20phỏng%20vấn.md) — Phase-by-phase prompt playbook
- [`docs/specs/`](docs/specs/spec-13-v2.md) — Product specifications across versions
- [`docs/ai-log.md`](docs/ai-log.md) — AI collaboration log recording decisions, edits, and rationale

---

**Author:** Vector Nguyen ([@VectorNguyen](https://github.com/VectorNguyen)) · built for IT students preparing for Intern & Fresher interviews.
