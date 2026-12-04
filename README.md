# BugBounty — The Code Review Detective

**Hunt the bugs. Understand the fix.**

BugBounty is a developer-focused, AI-assisted code review tool built for beginner programmers, students, and engineers reviewing small code snippets. It combines **deterministic static analysis** (works offline with zero API keys) with **optional OpenRouter AI mentoring** to catch bugs, explain why they matter, and guide developers toward clean fixes.

- **Live App:** https://bug-bounty-live.vercel.app
- **API Health Check:** https://bug-bounty-fawn.vercel.app/api/health

---

## Key Features

- **Hybrid Review Engine:** Always runs fast deterministic static analysis first, then merges optional OpenRouter AI findings without duplicates.
- **Offline Static Analysis:**
  - **JavaScript (Acorn AST):** Detects unsafe property access before null checks, `var` declarations, loose equality (`==`/`!=`), unused variables, empty `catch` blocks, `debugger` statements, `console.log`, and suspicious assignments inside `if`/`while` conditions.
  - **Targeted Scanners:** Supports TypeScript (`any`, loose equality, `var`), Python (mutable defaults, bare `except:`, `== None`), C/C++ (`gets()`, assignment in `if`), Java (`==` on strings), and PHP (`mysql_query`).
- **Interactive Monaco Workspace:** Syntax highlighting, built-in buggy code samples, `Ctrl+Enter` shortcut, and click-to-highlight navigation from any finding directly to its line in the editor.
- **Actionable Mentoring:** Every finding includes severity (`Critical`, `Error`, `Warning`, `Info`), explanation, why it matters, recommended fix, copyable code patch, and a debugging question.
- **Finding & History Management:** Mark findings as `Open`, `Resolved`, or `Dismissed`, reopen past reviews, and track real stats and top issue categories on the Dashboard (persisted in `LocalStorage`).
- **Privacy & Security First:** Submitted code is never executed on the server. Code is only sent to OpenRouter after explicit user consent. API keys are kept server-side in environment variables or in browser memory only—never saved to `LocalStorage`.

---

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, Monaco Editor (`@monaco-editor/react`), Framer Motion, Lucide React
- **Backend:** Node.js, Express.js, Acorn (JS AST Parser)
- **AI Provider:** OpenRouter Chat Completions API (user-configurable Model ID, supports free models)
- **Deployment:** Vercel (separate `client` and `server` deployments)

---

## Project Structure

```text
BugBounty/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # Sidebar, CodeWorkspace, FindingCard
│       ├── data/            # Supported languages & demo code samples
│       ├── pages/           # Dashboard, History, Settings
│       └── services/        # API client & LocalStorage persistence
├── server/                  # Express backend & analysis engines
│   ├── index.js             # API routes (/api/health, /api/review, /api/test-connection)
│   ├── staticAnalyzer.js    # Acorn AST & targeted rule scanners
│   └── openrouter.js        # OpenRouter integration, JSON validation & merging
└── .env.example             # Environment variable template
