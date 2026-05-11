import * as crypto from 'crypto';
import { Job } from '../../types';
import { Scraper } from './index';
import { logger } from '../../logger';
import { loadConfig } from '../../config';

export const linkedinScraper: Scraper = {
  name: 'LinkedIn',

  async scrapeJobs(roles: string[], locations: string[]): Promise<Job[]> {
    const config = loadConfig();
    const creds = config.platforms.linkedin?.credentials;
    if (!creds?.email) throw new Error('LinkedIn credentials not configured');

    logger.info('LinkedIn scraper: starting browser...');
    // TODO: Implement with Playwright
    // Pattern:
    //   1. const browser = await chromium.launch({ headless: true });
    //   2. Login at linkedin.com/login
    //   3. For each role × location: GET /jobs/search?keywords={role}&location={loc}
    //   4. Parse .job-card-container elements
    //   5. For each card: click → extract full description, requirements, salary
    //   6. Return Job[] with makeJobId(url) as id
    logger.warn('LinkedIn scraper not yet implemented — returning empty list');
    return [];
  }
};

export function makeJobId(url: string): string {
  return crypto.createHash('md5').update(url).digest('hex').slice(0, 12);
}
