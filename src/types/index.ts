export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  salary?: string;
  requirements: string[];
  description: string;
  url: string;
  platform: 'linkedin' | 'boss' | 'indeed' | 'other';
  scrapedAt: string;
}

export interface JobAnalysis {
  fitScore: number;
  gaps: string[];
  keywords: string[];
  recommendation: 'apply' | 'skip';
  reasoning: string;
}

export interface Application {
  id: string;
  jobId: string;
  status: 'pending' | 'submitted' | 'failed' | 'rejected' | 'interview';
  resumePath: string;
  coverLetterPath?: string;
  analysis: JobAnalysis;
  appliedAt?: string;
  createdAt: string;
  notes?: string;
}

export interface Config {
  targetRoles: string[];
  targetLocations: string[];
  maxApplicationsPerDay: number;
  platforms: {
    linkedin?: { enabled: boolean; credentials?: { email: string; password: string } };
    boss?: { enabled: boolean; credentials?: { phone: string; password: string } };
    indeed?: { enabled: boolean };
  };
  resume: { basePath: string };
  claude: { minFitScoreToApply: number };
}
