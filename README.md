# Internship Portal

A full-stack internship portal for students and the placement cell (admins), with
AI-assisted applications and applicant screening.

**Live demo:** https://internship-platform-3c6a.onrender.com (free hosting, so the first load can take a while)

## Structure

- `Frontend/` - React + Vite client
- `Backend/` - Node.js + Express + MongoDB API

## Features

**Students**
- Register / login (session kept across page refreshes)
- Browse internships with an instant **match score** (CGPA, branch and preferred skills)
- Apply with the questions set by the admin, enforced server-side
- **✨ Draft with AI**: Claude writes a first draft of an answer from the student's real profile
- Track application status and update profile
- **Mock interview training**: pick a role (embedded, data analyst, electrical, software) and a level; get rounds,
  cross-questions on your answers, project questions from your resume, a scorecard and progress over time.
  Run `npm run questions:load` in `Backend/` once so the question bank is up to date
- **Career tracks** (data analyst, embedded systems): sections to work through, timed tests, an SQL lab that runs
  your queries, coding problems and practice games. Company papers are kept out of this repository: put them in
  `Backend/private/accenture/` and run `npm run tracks:load` (with `MONGO_URI` set to the database to fill)

**Admins**
- Create internships with custom application questions, eligibility rules and deadlines
- View applicants ranked by match score
- Move applicants through *Under review → Shortlisted → Rejected*
- **✨ AI screening**: a short written review with strengths, gaps and a recommendation

## AI features

AI runs through the Anthropic API (Claude) or, free, through Groq (`GROQ_API_KEY`). It is optional:

- Without an AI key the app works fully. The draft button is disabled, and AI screening
  falls back to a rule-based review, clearly labelled as such.
- The match score is deterministic and never needs AI.

Endpoints: `GET /api/ai/status`, `POST /api/ai/draft-answer` (student),
`POST /api/ai/applicant-summary` (admin).

## Pages

| Page | Who | Purpose |
|---|---|---|
| `/` Home | everyone | Stats, latest notices, how it works |
| `/notices` | everyone | Filterable notices (general, placement, internship, deadline) |
| `/placements` | everyone | Aggregate stats and applications by branch (no personal data) |
| `/internships` | students | Listings with match score and eligibility |
| `/student/apply/:id` | students | Apply, with AI answer drafts |
| `/student/myApplication`, `/student/status` | students | Track applications |
| `/student/profile` | students | CGPA, branch, skills |
| `/admin/dashboard` | admin | Internships and applicants |
| `/admin/create-internship` | admin | Create an internship with custom questions |
| `/admin/internship/:id/applicants` | admin | Ranked applicants, AI screening, status changes |
| `/admin/notices` | admin | Publish and delete notices |

## Sample data

`npm run seed` (in `Backend/`) adds 8 students, 6 internships, applications and notices
for demos. All names and companies are fictional. Login with `placement@nita.demo` / `Admin@123`
or any student such as `aditi@nita.demo` / `Student@123`.
Use `npm run seed -- --reset` to wipe the data and reseed. Do not run it against a production database.

## Run Locally

### Backend

```powershell
cd Backend
npm install
copy .env.example .env   # then fill in MONGO_URI, JWT_SECRET, ADMIN_SIGNUP_CODE and optionally ANTHROPIC_API_KEY or GROQ_API_KEY
npm run dev
```

### Frontend

```powershell
cd Frontend
npm install
npm run dev
```

## Notes

- Frontend runs on `http://localhost:5173`; the backend is expected on `http://localhost:3000`.
- Admin accounts can only be created on the register page with the `ADMIN_SIGNUP_CODE` from `Backend/.env`.
- Change the API URL with `VITE_API_URL` in `Frontend/.env` (see `Frontend/.env.example`).
