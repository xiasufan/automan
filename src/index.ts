#!/usr/bin/env node
import { Command } from 'commander';
import { logger } from './logger';

const program = new Command();

program
  .name('automan')
  .description('Automated job search, resume tailoring, and application submission')
  .version('1.0.0');

program
  .command('run')
  .description('Full pipeline: scrape → analyze → customize → apply')
  .action(async () => {
    const { runPipeline } = await import('./pipeline');
    try {
      await runPipeline();
    } catch (err) {
      logger.error('Pipeline error', { error: String(err) });
      process.exit(1);
    }
  });

program
  .command('scrape')
  .description('Scrape and save jobs without applying')
  .action(async () => {
    const { scrapeAllPlatforms } = await import('./modules/scraper');
    const { storage } = await import('./modules/storage');
    const jobs = await scrapeAllPlatforms();
    const newJobs = jobs.filter(j => !storage.jobExists(j.id));
    for (const job of newJobs) storage.saveJob(job);
    logger.info(`Scraped ${jobs.length} jobs, ${newJobs.length} new`);
  });

program
  .command('analyze <jobId>')
  .description('Run Claude analysis on a specific job (dry-run, no application)')
  .action(async (jobId: string) => {
    const { storage } = await import('./modules/storage');
    const { getBaseResume } = await import('./modules/resume');
    const { runClaude, parseJsonResponse } = await import('./ai/claude-runner');
    const { JobAnalysis } = await import('./types');

    const jobs = storage.getJobsForApplication();
    const job = jobs.find(j => j.id === jobId);
    if (!job) { logger.error(`Job ${jobId} not found`); process.exit(1); }

    const baseResume = getBaseResume();
    const context = `JOB_JSON:\n${JSON.stringify(job, null, 2)}\n\nRESUME_MD:\n${baseResume}`;
    const raw = runClaude('analyze-job', context);
    const analysis = parseJsonResponse(raw);
    console.log(JSON.stringify(analysis, null, 2));
  });

program
  .command('stats')
  .description('Show application statistics')
  .action(async () => {
    const { storage } = await import('./modules/storage');
    const stats = storage.getStats();
    console.table(stats);
  });

program.parseAsync(process.argv).catch(err => {
  logger.error('Fatal', { error: String(err) });
  process.exit(1);
});
