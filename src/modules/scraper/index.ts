import { Job } from '../../types';
import { loadConfig } from '../../config';
import { logger } from '../../logger';
import { linkedinScraper } from './linkedin';
import { bossScraper } from './boss';

export interface Scraper {
  name: string;
  scrapeJobs(roles: string[], locations: string[]): Promise<Job[]>;
}

export async function scrapeAllPlatforms(): Promise<Job[]> {
  const config = loadConfig();
  const scrapers: Scraper[] = [];

  if (config.platforms.linkedin?.enabled) scrapers.push(linkedinScraper);
  if (config.platforms.boss?.enabled) scrapers.push(bossScraper);

  if (scrapers.length === 0) {
    logger.warn('No scrapers enabled. Enable at least one platform in config/config.json.');
    return [];
  }

  const allJobs: Job[] = [];

  for (const scraper of scrapers) {
    try {
      logger.info(`Scraping ${scraper.name}...`);
      const jobs = await scraper.scrapeJobs(config.targetRoles, config.targetLocations);
      logger.info(`${scraper.name}: found ${jobs.length} jobs`);
      allJobs.push(...jobs);
    } catch (err) {
      logger.error(`Scraper ${scraper.name} failed`, { error: String(err) });
    }
  }

  return allJobs;
}
