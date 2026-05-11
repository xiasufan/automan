import * as crypto from 'crypto';
import { Job, Application, JobAnalysis } from '../types';
import { loadConfig } from '../config';
import { logger } from '../logger';
import { scrapeAllPlatforms } from '../modules/scraper';
import { storage } from '../modules/storage';
import { getBaseResume, saveCustomizedResume, saveCoverLetter } from '../modules/resume';
import { submitApplication } from '../modules/applicator';
import { runClaude, parseJsonResponse, ClaudeTask } from '../ai/claude-runner';

function generateId(): string {
  return crypto.randomBytes(6).toString('hex');
}

/** Build a compact job context string, trimming description to control token usage. */
function buildJobContext(job: Job, maxDescChars = 2000): string {
  const compact = {
    title: job.title,
    company: job.company,
    location: job.location,
    salary: job.salary,
    requirements: job.requirements,
    description: job.description.slice(0, maxDescChars)
  };
  return JSON.stringify(compact, null, 2);
}

async function processJob(job: Job, baseResume: string): Promise<void> {
  const config = loadConfig();
  logger.info(`Processing: ${job.title} @ ${job.company}`);

  // Step 1 — Analyze fit
  const analysisContext = `JOB_JSON:\n${buildJobContext(job)}\n\nRESUME_MD:\n${baseResume}`;
  const analysisRaw = runClaude('analyze-job', analysisContext);
  const analysis = parseJsonResponse<JobAnalysis>(analysisRaw);

  logger.info(`  fit=${analysis.fitScore}/10 → ${analysis.recommendation} — ${analysis.reasoning}`);

  if (analysis.recommendation === 'skip' || analysis.fitScore < config.claude.minFitScoreToApply) {
    const app: Application = {
      id: generateId(),
      jobId: job.id,
      status: 'pending',
      resumePath: '',
      analysis,
      createdAt: new Date().toISOString(),
      notes: `Skipped: fitScore ${analysis.fitScore} < threshold ${config.claude.minFitScoreToApply}`
    };
    storage.saveApplication(app);
    return;
  }

  // Step 2 — Customize resume
  const resumeContext =
    `JOB_JSON:\n${buildJobContext(job)}\n\nANALYSIS_JSON:\n${JSON.stringify(analysis, null, 2)}\n\nRESUME_MD:\n${baseResume}`;
  const customizedResume = runClaude('customize-resume', resumeContext);
  const resumePath = saveCustomizedResume(job.id, customizedResume);

  // Step 3 — Cover letter
  const coverContext = `JOB_JSON:\n${buildJobContext(job)}\n\nRESUME_MD:\n${customizedResume}`;
  const coverLetter = runClaude('write-cover-letter', coverContext);
  const coverPath = saveCoverLetter(job.id, coverLetter);

  // Step 4 — Submit
  const app: Application = {
    id: generateId(),
    jobId: job.id,
    status: 'pending',
    resumePath,
    coverLetterPath: coverPath,
    analysis,
    createdAt: new Date().toISOString()
  };
  storage.saveApplication(app);

  const result = await submitApplication(job, app);
  const finalStatus: Application['status'] = result.success ? 'submitted' : 'failed';
  storage.updateApplicationStatus(app.id, finalStatus, result.notes);

  if (result.success) {
    logger.info(`  Applied! ${job.title} @ ${job.company}`);
  } else {
    logger.warn(`  Submit failed: ${result.notes}`);
  }
}

export async function runPipeline(): Promise<void> {
  logger.info('=== AutoMan pipeline starting ===');
  const config = loadConfig();

  // Phase 1: Scrape
  const scraped = await scrapeAllPlatforms();
  const newJobs = scraped.filter(j => !storage.jobExists(j.id));
  logger.info(`Scraped ${scraped.length} jobs, ${newJobs.length} new`);
  for (const job of newJobs) storage.saveJob(job);

  // Phase 2: Process pending jobs
  const baseResume = getBaseResume();
  const queue = storage.getJobsForApplication();
  logger.info(`Processing ${Math.min(queue.length, config.maxApplicationsPerDay)} jobs (daily cap: ${config.maxApplicationsPerDay})`);

  let processed = 0;
  for (const job of queue) {
    if (processed >= config.maxApplicationsPerDay) break;
    try {
      await processJob(job, baseResume);
    } catch (err) {
      logger.error(`Failed to process job ${job.id} (${job.title})`, { error: String(err) });
    }
    processed++;
  }

  const stats = storage.getStats();
  logger.info('=== Pipeline complete ===', stats);
}
