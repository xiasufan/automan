import * as crypto from 'crypto';
import { Job } from '../../types';
import { Scraper } from './index';
import { logger } from '../../logger';
import { loadConfig } from '../../config';

export const bossScraper: Scraper = {
  name: 'Boss直聘',

  async scrapeJobs(roles: string[], locations: string[]): Promise<Job[]> {
    const config = loadConfig();
    const creds = config.platforms.boss?.credentials;
    if (!creds?.phone) throw new Error('Boss直聘 credentials not configured');

    logger.info('Boss直聘 scraper: starting browser...');
    // TODO: Implement with Playwright
    // Pattern:
    //   1. const browser = await chromium.launch({ headless: false }); // Boss detects headless
    //   2. Login at www.zhipin.com with phone + password
    //   3. For each role × location: GET /web/geek/job?query={role}&city={cityCode}
    //   4. Parse .job-card-wrapper elements
    //   5. For each card: extract title, company, salary, requirements, description
    //   6. Return Job[] with makeJobId(url) as id
    logger.warn('Boss直聘 scraper not yet implemented — returning empty list');
    return [];
  }
};

export function makeJobId(url: string): string {
  return crypto.createHash('md5').update(url).digest('hex').slice(0, 12);
}
