Analyze the job posting against the candidate's resume. Output JSON only — no preamble.

OUTPUT FORMAT:
```json
{
  "fitScore": <1-10>,
  "gaps": ["specific missing skills or experience"],
  "keywords": ["terms from JD to add to resume"],
  "recommendation": "apply" | "skip",
  "reasoning": "one sentence"
}
```

Rules:
- fitScore 7+ → "apply", 4-6 → your call based on gaps, <4 → "skip"
- gaps: only real gaps, max 4 items
- keywords: terms that appear in JD but not in resume, max 6 items

---JOB---
{{JOB_JSON}}

---RESUME---
{{RESUME_MD}}
