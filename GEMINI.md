# GEMINI.md — Project Instructions & Agent Guidelines

## 1. Project Overview
A web-first personal money tracking and management application designed to reflect real-world finances across multiple funding sources (physical cash, bank accounts, and e-wallets).

### Tech Stack
- **Framework:** Next.js (App Router, `src/` directory, Server Components & Server Actions)
- **Package Manager:** `pnpm` (Strictly enforced — do not use `npm` or `yarn`)
- **Styling & UI:** Tailwind CSS + `shadcn/ui`
- **Database & ORM:** PostgreSQL (Neon) + Drizzle ORM
- **Authentication:** Better Auth
- **Forms & Validation:** React Hook Form + Zod
- **Client State:** Zustand (strictly for complex client UI state; keep server data on the server)

---

## 2. Core Agent Directives

### Strict Sequential Execution
1. Complete the project strictly **one feature at a time** following the Execution Roadmap.
2. **Zero-Bug Progression:** Do NOT move to the next task if the current feature is incomplete, fails type-checking, or has unresolved bugs.
3. Always verify the build and types before committing.

### Atomic Commits & Git Rules
- **Atomic Commits Only:** Every commit must represent **one single, logical change** (e.g., installing a dependency, adding a schema, building a specific form, fixing a single bug). Never bundle unrelated changes into one commit.
- **Stage Selectively:** Avoid blind `git add .` when multiple unrelated files are modified. Stage only the files relevant to the current atomic change (`git add <file1> <file2>`).
- **Conventional Commits Format:**
  - `feat(<scope>): <description>` — New user-facing feature
  - `fix(<scope>): <description>` — Bug fix
  - `chore(<scope>): <description>` — Setup, dependencies, tooling
  - `refactor(<scope>): <description>` — Code restructuring without behavior change
  - `style(<scope>): <description>` — UI/CSS/formatting tweaks
  - `db(<scope>): <description>` — Database schema or migration changes

---

## 3. Command Reference (`pnpm`)

### Project Initialization
```bash
# Initialize Next.js with TypeScript, Tailwind, ESLint, App Router, and src/ directory
pnpm create next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-pnpm

# Initialize shadcn/ui
pnpm dlx shadcn@latest init
```

### Installing Dependencies
```bash
# Core Database & ORM
pnpm add drizzle-orm @neondatabase/serverless dotenv
pnpm add -D drizzle-kit tsx

# Auth, Validation, Forms & State
pnpm add better-auth zod react-hook-form @hookform/resolvers zustand lucide-react recharts
```

### Database Commands (Drizzle)
```bash
# Generate SQL migrations from schema
pnpm dlx drizzle-kit generate

# Push schema directly to Neon PostgreSQL
pnpm dlx drizzle-kit push

# Open Drizzle Studio to inspect data
pnpm dlx drizzle-kit studio
```

### Development & Verification (Run before every commit)
```bash
# Start local dev server
pnpm dev

# Run ESLint
pnpm lint

# Run TypeScript type check
pnpm exec tsc --noEmit

# Test production build
pnpm build
```

### Atomic Git Workflow
```bash
# 1. Check modified files
git status

# 2. Stage only files belonging to the current atomic task
git add src/path/to/file.ts

# 3. Commit using Conventional Commits
git commit -m "feat(wallets): add create wallet server action"
```

---

## 4. Detailed Application Features

### 1. Authentication
- Secure Email & Password registration and login.
- Persistent, protected sessions across the web app.
- Unauthenticated users are redirected to `/login`.

### 2. Dynamic Wallets (Accounts)
- Users can create, edit, and delete unlimited wallets (e.g., "BCA Main", "DANA", "OVO", "Physical Cash").
- Every wallet has a liquidity type: `CASH`, `BANK`, or `E_WALLET`.
- Users input an initial real-world balance upon creation so the app stays synced with reality.

### 3. Dynamic Categories
- Users can create, edit, and delete custom categories (no hardcoded limitations).
- Every category is typed as either `INCOME` or `EXPENSE`.
- Supports custom icons/emojis and color tags for quick visual scanning.

### 4. Transaction Engine
- **Income:** Logs incoming money and automatically adds to the selected wallet's balance.
- **Expense:** Logs outgoing money and automatically deducts from the selected wallet's balance.
- **Inter-Wallet Transfer:** Moves money from a source wallet to a destination wallet (e.g., ATM withdrawal or e-wallet top-up). Deducts from source and adds to destination **without** altering total net worth or counting as an expense.
- **Contextual Notes:** Optional note field on every transaction.

### 5. Analytics Dashboard
- **Total Net Worth:** Real-time aggregated sum of all active wallets.
- **Liquidity Split:** Visual separation showing **Total Physical Cash** vs. **Total Digital Money** (`BANK` + `E_WALLET`).
- **Monthly Cash Flow:** Visual chart comparing total monthly income vs. total monthly expenses.
- **Recent Activity Feed:** Paginated, chronological list of recent transactions with edit/delete actions.

---

## 5. Execution Roadmap (Atomic Phases)

### Phase 1: Project Setup
1. Initialize Next.js with `pnpm` and `src/` directory. -> **Commit:** `chore(init): scaffold nextjs app with pnpm and tailwind`
2. Configure `shadcn/ui` and base layout/theme. -> **Commit:** `chore(ui): initialize shadcn/ui and base theme`

### Phase 2: Database Layer
1. Install Drizzle ORM and configure `drizzle.config.ts` with Neon PostgreSQL. -> **Commit:** `chore(db): configure drizzle orm and neon connection`
2. Define schemas (Users, Wallets, Categories, Transactions) and push to database. -> **Commit:** `db(schema): define initial tables and push to postgres`

### Phase 3: Authentication
1. Configure Better Auth with Drizzle adapter and API route handler. -> **Commit:** `feat(auth): setup better-auth with drizzle adapter`
2. Build Login and Register pages with Zod + React Hook Form. -> **Commit:** `feat(auth): add login and registration ui forms`
3. Add route protection middleware/session guards for dashboard routes. -> **Commit:** `feat(auth): protect dashboard routes with session checks`

### Phase 4: Dynamic Wallets & Categories
1. Implement Server Actions for Wallets (Create, Read, Update, Delete). -> **Commit:** `feat(wallets): implement wallet crud server actions`
2. Build Wallets management UI (list, add/edit modal, liquidity type badges). -> **Commit:** `feat(wallets): build wallet management ui and forms`
3. Implement Server Actions for Categories (Create, Read, Update, Delete). -> **Commit:** `feat(categories): implement category crud server actions`
4. Build Categories management UI (income/expense tabs, custom icon/color picker). -> **Commit:** `feat(categories): build category management ui and forms`

### Phase 5: Transaction Engine
1. Implement Server Actions for Income, Expense, and Transfer (with atomic database transactions to update wallet balances accurately). -> **Commit:** `feat(transactions): implement transaction server actions and balance updates`
2. Build Transaction entry modal/form (dynamic wallet/category dropdowns, transfer mode, notes). -> **Commit:** `feat(transactions): build add transaction modal form`
3. Build paginated Recent Activity table with edit and delete actions. -> **Commit:** `feat(transactions): add recent activity table with edit and delete`

### Phase 6: Analytics Dashboard
1. Build Net Worth & Liquidity Split summary cards (Cash vs. Digital). -> **Commit:** `feat(dashboard): add net worth and liquidity split cards`
2. Build Monthly Cash Flow chart component. -> **Commit:** `feat(dashboard): add monthly income vs expense cash flow chart`
3. Assemble the complete Dashboard page and verify full production build (`pnpm build`). -> **Commit:** `feat(dashboard): assemble main dashboard overview`