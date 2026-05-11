# AutoMan — Automated Job Application System

## What This Is
AutoMan scrapes job listings, uses Claude to analyze fit and customize resumes, then submits applications automatically. Claude Code CLI is invoked by the Node.js pipeline for AI tasks only; all I/O, scraping, and storage are handled in pure Node.js.

## How Claude Is Invoked
The pipeline writes a temp context file and calls:
```
claude --print --dangerously-skip-permissions
```
with the combined prompt + context piped via stdin. **Always output exactly the format specified below — no preamble, no explanation.**

---

## Task Contracts

### Task: `analyze-job`
**Input format:**
```
JOB_JSON: { id, title, company, location, salary, requirements[], description, url, platform }
RESUME_MD: [full resume markdown]
```
**Output:** Valid JSON only:
```json
{
  "fitScore": 7,
  "gaps": ["missing Python experience", "no AWS certification"],
  "keywords": ["distributed systems", "k8s", "Go"],
  "recommendation": "apply",
  "reasoning": "Strong backend match, 2 minor gaps"
}
```
- `fitScore`: 1–10. 7+ = apply, 4–6 = borderline, <4 = skip
- `recommendation`: "apply" | "skip"

---

### Task: `customize-resume`
**Input format:**
```
JOB_JSON: { ... }
ANALYSIS_JSON: { fitScore, gaps, keywords, recommendation, reasoning }
RESUME_MD: [current resume markdown]
```
**Output:** Complete resume in identical markdown format. Changes allowed: reorder bullet points, rephrase achievements to use job keywords, promote relevant sections. **Never invent facts.**

---

### Task: `write-cover-letter`
**Input format:**
```
JOB_JSON: { ... }
RESUME_MD: [customized resume markdown]
```
**Output:** 3-paragraph cover letter in markdown. Structure:
1. Opening: role + strongest qualification
2. 2–3 specific achievements matching job
3. Closing: call to action

---

## File Layout
| Path | Purpose |
|------|---------|
| `data/resumes/base-resume.md` | Candidate's base resume — edit this |
| `config/config.json` | User config (copy from `config.example.json`) |
| `data/automan.db` | SQLite: jobs + applications tables |
| `data/applications/{jobId}/resume.md` | Per-job customized resume |
| `data/applications/{jobId}/cover-letter.md` | Per-job cover letter |
| `data/logs/YYYY-MM-DD.log` | Daily debug log |
| `data/logs/error.log` | Errors only |

## Database Schema
```sql
-- jobs: scraped job listings
CREATE TABLE jobs (
  id TEXT PRIMARY KEY,          -- md5(url)[0:12]
  title TEXT, company TEXT, location TEXT, salary TEXT,
  url TEXT, platform TEXT,
  description TEXT, requirements TEXT,  -- requirements is JSON array
  scraped_at TEXT, created_at TEXT
);

-- applications: one per job processed
CREATE TABLE applications (
  id TEXT PRIMARY KEY,
  job_id TEXT REFERENCES jobs(id),
  status TEXT,  -- pending|submitted|failed|rejected|interview
  resume_path TEXT, cover_letter_path TEXT,
  analysis TEXT,  -- JSON: JobAnalysis
  applied_at TEXT, created_at TEXT, notes TEXT
);
```

## Token-Efficiency Rules
1. Pass only `requirements` + `description` from the job object (not raw HTML)
2. Trim resume to ~800 tokens max before passing to Claude
3. One Claude call per task — no follow-up calls in a single job cycle
4. Prompt templates live in `src/ai/prompts/*.md` — keep them under 200 tokens
