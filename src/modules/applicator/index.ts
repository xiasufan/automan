import { Job, Application } from '../../types';
import { logger } from '../../logger';

export interface ApplicationResult {
  success: boolean;
  notes?: string;
  appliedAt?: string;
}

export async function submitApplication(job: Job, application: Application): Promise<ApplicationResult> {
  logger.info(`Submitting: ${job.title} @ ${job.company} [${job.platform}]`);

  switch (job.platform) {
    case 'linkedin': return submitLinkedIn(job, application);
    case 'boss':     return submitBoss(job, application);
    default:
      return { success: false, notes: `Platform '${job.platform}' has no applicator` };
  }
}

async function submitLinkedIn(_job: Job, _app: Application): Promise<ApplicationResult> {
  // TODO: Implement LinkedIn Easy Apply with Playwright
  // Pattern:
  //   1. Navigate to job.url
  //   2. Click "Easy Apply" button
  //   3. Fill form fields: name, email, phone, resume upload (app.resumePath)
  //   4. Handle multi-step forms (next/submit)
  //   5. Return { success: true, appliedAt: new Date().toISOString() }
  logger.warn('LinkedIn applicator not yet implemented');
  return { success: false, notes: 'Not implemented' };
}

async function submitBoss(_job: Job, _app: Application): Promise<ApplicationResult> {
  // TODO: Implement Boss直聘 application with Playwright
  // Pattern:
  //   1. Navigate to job.url
  //   2. Click "立即沟通" button
  //   3. Send greeting message using cover letter intro paragraph
  //   4. Return { success: true, appliedAt: new Date().toISOString() }
  logger.warn('Boss直聘 applicator not yet implemented');
  return { success: false, notes: 'Not implemented' };
}
