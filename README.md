# LexisExam — Online English Examination Platform

A full-stack, database-connected Online English Examination Platform built with **React, Vite, Tailwind CSS, and Supabase** (PostgreSQL, Auth, Storage, Realtime, Edge Functions), designed for **$0 / free-tier** deployment on **Cloudflare Pages**.

> **Disclaimer:** LexisExam provides unofficial IELTS-style practice and institutional English assessments. Any estimated band scores are unofficial indicators and do not represent official IELTS certification.

---

## Core Features

1. **Three Role-Based Portals (Admin, Teacher, Student)**
   - Enforced via **Supabase Row Level Security (RLS)** and database triggers (self-registration always creates `student` accounts; only administrators can assign `teacher` or `admin` roles).
2. **Teacher Exam Builder (No Code Required)**
   - Create, edit, preview, draft, publish, and archive complete examinations through the web UI.
   - **Listening Builder:** Upload MP3/audio files to Supabase Storage, configure playback limits (`max_plays`, seek rules), attach maps/diagrams, and create question groups across 10 IELTS question formats.
   - **Reading Builder:** Create multiple reading passages, attach images, and build question groups across 13 IELTS question formats with sequential numbering and alternative answer variations.
   - **Writing Builder:** Configure Academic & General Training Task 1 / Task 2 prompts, attach charts/graphs/diagrams, set word limits, time allocations, and evaluation rubrics.
   - **Immutable Versioning:** Publishing creates a snapshot in `exam_versions` (excluding answer keys) so editing a published exam never mutates active student attempts.
3. **Two-Panel Examination Player (Engnovate-Inspired)**
   - **Desktop / Tablet:** 50/50 split workspace with a draggable divider and **independently scrollable left (content) and right (questions/editor) panels**, locked viewport (no body scroll), sticky header, and numbered Question Navigator.
   - **Mobile:** Segmented `Content` / `Questions` tabs that preserve DOM state, typed answers, writing content, and scroll positions without reloading.
4. **Individual & Group Examinations**
   - Self-paced individual attempts from the searchable Exam Library.
   - Scheduled group sessions with unique access codes, capacity limits, server-authoritative deadlines, and live participant monitoring via Supabase Realtime.
5. **Server-Authoritative Lifecycle & Automatic Scoring**
   - Server-recorded `started_at` and `server_deadline` in PostgreSQL.
   - Debounced database autosave, connection status indicator, browser refresh recovery, and automatic submission on expiration.
   - Automatic grading of Listening and objective Reading questions inside `SECURITY DEFINER` PostgreSQL RPCs (`submit_exam_attempt`), keeping `question_answer_keys` completely inaccessible to students.
6. **Writing Evaluation (Manual + Optional AI)**
   - Manual teacher rubric grading, feedback, draft saving, and final result publication.
   - Optional AI-assisted Writing evaluation via the `evaluate-writing` Supabase Edge Function (API keys stored strictly in Supabase Edge Function Secrets; gracefully falls back to manual teacher grading when unconfigured).

---

## Technology Stack & $0 Free-Tier Architecture

| Layer | Technology | Free-Tier Limits & Notes |
| --- | --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide React, React Router | Static SPA bundle |
| **Hosting** | Cloudflare Pages | Unlimited static bandwidth, 500 builds/month |
| **Database & Auth** | Supabase PostgreSQL + Supabase Auth | 500 MB DB, 50,000 MAU |
| **Media Storage** | Supabase Storage (`exam-media` bucket) | 1 GB storage, 50 MB max file size (compress MP3s to 64–96 kbps) |
| **Realtime** | Supabase Realtime | 200 concurrent connections on free tier |
| **Server Logic** | PostgreSQL RPCs + Supabase Edge Functions | 500K Edge Function invocations/month |

---

## Project Structure

```text
src/
  components/
    common/            # Button, Badge, Card, Modal, DataTable, FormFields, ProtectedRoute
    dashboard/         # StatCard
    exam-player/       # ExamPlayerShell, TwoPanelWorkspace, QuestionRenderer, QuestionNavigator
    question-builder/  # ListeningBuilderTab, ReadingBuilderTab, WritingBuilderTab, QuestionEditorModal
  config/              # env.js, constants.js (question types, band estimator)
  context/             # AuthContext.jsx, ToastContext.jsx
  layouts/             # PublicLayout.jsx, DashboardLayout.jsx
  pages/
    public/            # LandingPage, LoginPage, RegisterPage, JoinByCodePage, StatusPages
    student/           # StudentDashboard, ExamLibraryPage, ExamInstructionsPage, ExamPlayerPage, Results
    teacher/           # TeacherDashboard, CreateExamWizardPage, ExamBuilderPage, ExamPreviewPage, GroupSessionsPage, WritingEvaluationPage
    admin/             # AdminDashboard, AdminUsersPage, AdminExamsPage, AdminSettingsPage
  services/
    supabase/          # client.js, authService.js, storageService.js
    exams/             # examService.js, builderService.js
    sessions/          # sessionService.js
    attempts/          # attemptService.js
    evaluation/        # evaluationService.js
    admin/             # adminService.js
  styles/              # index.css
  test/                # scoring.test.js, ExamPlayerShell.test.jsx
  utils/               # formatters.js, scoring.js
supabase/
  migrations/          # 001_initial_schema.sql .. 005_seed_rubrics.sql
  functions/           # evaluate-writing/index.ts
public/
  _redirects           # Cloudflare Pages SPA fallback
```

---

## Local Setup & Supabase Configuration

### 1. Clone & Install
```bash
git clone https://github.com/FaganAhmadov/english-examination-platform.git
cd english-examination-platform
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in your Supabase project's **URL** and **Anon Key** (safe for frontend):
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_APP_NAME=LexisExam
```
> **Security Rule:** Never put `SUPABASE_SERVICE_ROLE_KEY` or any AI API key in `.env` or any `VITE_*` variable.

### 3. Run Database Migrations in Supabase
Open your Supabase Dashboard &rarr; **SQL Editor** and run the migration files in order:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_rpc_functions.sql`
4. `supabase/migrations/004_storage_buckets.sql`
5. `supabase/migrations/005_seed_rubrics.sql`

### 4. Create Your First Admin Account
1. Register a normal account through `/register`.
2. In Supabase Dashboard &rarr; **SQL Editor**, promote that account to `admin`:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@example.com';
   ```
3. From `/admin/users`, you can now promote other accounts to `teacher` or `admin`.

### 5. (Optional) Configure AI Writing Evaluation
If you wish to enable optional AI Writing suggestions:
1. Deploy the Edge Function:
   ```bash
   supabase functions deploy evaluate-writing
   ```
2. Set secrets in Supabase (never in frontend):
   ```bash
   supabase secrets set AI_PROVIDER=gemini AI_API_KEY=your-key AI_MODEL=gemini-2.0-flash
   ```
   *(If not configured, the platform continues working normally using manual teacher grading.)*

### 6. Run Locally & Run Tests
```bash
npm run dev
npm test
npm run build
```

---

## Cloudflare Pages Deployment

1. Push this repository to GitHub (`main` branch).
2. In **Cloudflare Dashboard &rarr; Workers & Pages &rarr; Create &rarr; Pages &rarr; Connect to Git**, select the repository.
3. Configure build settings:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Add environment variables in Cloudflare Pages Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. `public/_redirects` (`/* /index.html 200`) ensures client-side React Router paths work on page refresh.
6. In **Supabase Dashboard &rarr; Authentication &rarr; URL Configuration**, add your Cloudflare Pages URL (`https://your-site.pages.dev`) to **Site URL** and **Redirect URLs**.
