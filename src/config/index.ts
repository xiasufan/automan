import * as fs from 'fs';
import * as path from 'path';
import { Config } from '../types';

const CONFIG_PATH = path.join(process.cwd(), 'config', 'config.json');

let _config: Config | null = null;

export function loadConfig(): Config {
  if (_config) return _config;
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(
      `Config not found at ${CONFIG_PATH}.\nCopy config/config.example.json → config/config.json and fill in your details.`
    );
  }
  _config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8')) as Config;
  return _config;
}
