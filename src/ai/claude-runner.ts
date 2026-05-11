import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { logger } from '../logger';

export type ClaudeTask = 'analyze-job' | 'customize-resume' | 'write-cover-letter';

const PROMPTS_DIR = path.join(__dirname, 'prompts');

function loadPrompt(task: ClaudeTask): string {
  const file = path.join(PROMPTS_DIR, `${task}.md`);
  if (!fs.existsSync(file)) throw new Error(`Prompt template not found: ${file}`);
  return fs.readFileSync(file, 'utf-8');
}

/**
 * Invoke `claude --print` with a prompt template + context via stdin.
 * Keeps each call a single non-interactive session for token efficiency.
 */
export function runClaude(task: ClaudeTask, context: string): string {
  const prompt = loadPrompt(task);
  const fullInput = `${prompt}\n\n---\n\n${context}`;

  logger.debug(`Claude task: ${task} (input ~${Math.round(fullInput.length / 4)} tokens est.)`);
  const t0 = Date.now();

  const result = spawnSync('claude', ['--print', '--dangerously-skip-permissions'], {
    input: fullInput,
    encoding: 'utf-8',
    shell: process.platform === 'win32',
    timeout: 90_000,
    maxBuffer: 10 * 1024 * 1024
  });

  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Claude '${task}' exited ${result.status}:\n${result.stderr}`);
  }

  logger.debug(`Claude '${task}' done in ${Date.now() - t0}ms`);
  return result.stdout.trim();
}

/** Extract the first JSON object or fenced json block from Claude's response. */
export function parseJsonResponse<T>(raw: string): T {
  const fenced = raw.match(/```json\s*([\s\S]*?)```/);
  const jsonStr = fenced ? fenced[1].trim() : raw.match(/\{[\s\S]*\}/)![0];
  if (!jsonStr) throw new Error(`No JSON in Claude response:\n${raw.slice(0, 300)}`);
  return JSON.parse(jsonStr) as T;
}
