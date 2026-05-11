import Database from 'better-sqlite3';
import * as path from 'path';
import * as fs from 'fs';
import { Job, Application } from '../../types';
import { logger } from '../../logger';

const DB_PATH = path.join(process.cwd(), 'data', 'automan.db');

let _db: Database.Database | null = null;

function db(): Database.Database {
  if (_db) return _db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  _db = new Database(DB_PATH);
  _db.pragma('journal_mode = WAL');
  migrate(_db);
  return _db;
}

function migrate(d: Database.Database): void {
  d.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      location TEXT,
      salary TEXT,
      url TEXT NOT NULL,
      platform TEXT NOT NULL,
      description TEXT,
      requirements TEXT,
      scraped_at TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL REFERENCES jobs(id),
      status TEXT NOT NULL DEFAULT 'pending',
      resume_path TEXT,
      cover_letter_path TEXT,
      analysis TEXT,
      applied_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      notes TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_jobs_platform ON jobs(platform);
    CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
  `);
}

export const storage = {
  saveJob(job: Job): void {
    db().prepare(`
      INSERT OR REPLACE INTO jobs
        (id, title, company, location, salary, url, platform, description, requirements, scraped_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      job.id, job.title, job.company, job.location ?? null, job.salary ?? null,
      job.url, job.platform, job.description,
      JSON.stringify(job.requirements), job.scrapedAt
    );
    logger.debug(`Saved job: ${job.title} @ ${job.company} [${job.id}]`);
  },

  jobExists(id: string): boolean {
    return !!(db().prepare('SELECT id FROM jobs WHERE id = ?').get(id));
  },

  getJobsForApplication(): Job[] {
    const rows = db().prepare(`
      SELECT j.* FROM jobs j
      LEFT JOIN applications a ON j.id = a.job_id
      WHERE a.id IS NULL
      ORDER BY j.scraped_at DESC
      LIMIT 50
    `).all() as Record<string, unknown>[];

    return rows.map(r => ({
      ...(r as Omit<Job, 'requirements'>),
      requirements: JSON.parse((r.requirements as string) || '[]') as string[]
    }));
  },

  saveApplication(app: Application): void {
    db().prepare(`
      INSERT OR REPLACE INTO applications
        (id, job_id, status, resume_path, cover_letter_path, analysis, applied_at, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      app.id, app.jobId, app.status,
      app.resumePath ?? null, app.coverLetterPath ?? null,
      JSON.stringify(app.analysis),
      app.appliedAt ?? null, app.notes ?? null
    );
  },

  updateApplicationStatus(id: string, status: Application['status'], notes?: string): void {
    db().prepare('UPDATE applications SET status = ?, notes = ? WHERE id = ?')
      .run(status, notes ?? null, id);
    logger.debug(`Application ${id} → ${status}`);
  },

  getStats(): Record<string, number> {
    const count = (sql: string) => (db().prepare(sql).get() as { c: number }).c;
    return {
      totalJobs:    count('SELECT COUNT(*) as c FROM jobs'),
      pending:      count("SELECT COUNT(*) as c FROM applications WHERE status = 'pending'"),
      submitted:    count("SELECT COUNT(*) as c FROM applications WHERE status = 'submitted'"),
      failed:       count("SELECT COUNT(*) as c FROM applications WHERE status = 'failed'"),
      interviews:   count("SELECT COUNT(*) as c FROM applications WHERE status = 'interview'"),
      rejected:     count("SELECT COUNT(*) as c FROM applications WHERE status = 'rejected'")
    };
  }
};
