import * as fs from 'fs';
import * as path from 'path';
import { loadConfig } from '../../config';
import { logger } from '../../logger';

export function getBaseResume(): string {
  const config = loadConfig();
  const resumePath = path.join(process.cwd(), config.resume.basePath);
  if (!fs.existsSync(resumePath)) {
    throw new Error(
      `Base resume not found at ${resumePath}.\nFill in data/resumes/base-resume.md with your details.`
    );
  }
  return fs.readFileSync(resumePath, 'utf-8');
}

export function saveCustomizedResume(jobId: string, content: string): string {
  const dir = path.join(process.cwd(), 'data', 'applications', jobId);
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, 'resume.md');
  fs.writeFileSync(filePath, content, 'utf-8');
  logger.debug(`Saved customized resume → ${filePath}`);
  return filePath;
}

export function saveCoverLetter(jobId: string, content: string): string {
  const dir = path.join(process.cwd(), 'data', 'applications', jobId);
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, 'cover-letter.md');
  fs.writeFileSync(filePath, content, 'utf-8');
  logger.debug(`Saved cover letter → ${filePath}`);
  return filePath;
}
