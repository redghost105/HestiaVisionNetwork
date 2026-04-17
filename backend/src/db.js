import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(__dirname, '..', 'data', 'network.db');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS people (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      skill_sets TEXT DEFAULT '[]',
      offerings TEXT DEFAULT '[]',
      current_projects TEXT DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      llm_generated INTEGER DEFAULT 0,
      onboarding_notes TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      documents TEXT DEFAULT '[]',
      progress INTEGER DEFAULT 0,
      next_steps TEXT DEFAULT '[]',
      status TEXT DEFAULT 'planning',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      llm_generated INTEGER DEFAULT 0,
      goals TEXT DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS connections (
      id TEXT PRIMARY KEY,
      person1_id TEXT NOT NULL,
      person2_id TEXT NOT NULL,
      strength REAL DEFAULT 0.5,
      reason TEXT DEFAULT '',
      type TEXT DEFAULT 'manual',
      created_at TEXT NOT NULL,
      confirmed_at TEXT,
      FOREIGN KEY (person1_id) REFERENCES people(id) ON DELETE CASCADE,
      FOREIGN KEY (person2_id) REFERENCES people(id) ON DELETE CASCADE,
      UNIQUE(person1_id, person2_id)
    );

    CREATE TABLE IF NOT EXISTS person_projects (
      person_id TEXT NOT NULL,
      project_id TEXT NOT NULL,
      role TEXT DEFAULT '',
      progress INTEGER DEFAULT 0,
      PRIMARY KEY (person_id, project_id),
      FOREIGN KEY (person_id) REFERENCES people(id) ON DELETE CASCADE,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_connections_p1 ON connections(person1_id);
    CREATE INDEX IF NOT EXISTS idx_connections_p2 ON connections(person2_id);
    CREATE INDEX IF NOT EXISTS idx_pp_person ON person_projects(person_id);
    CREATE INDEX IF NOT EXISTS idx_pp_project ON person_projects(project_id);
  `);
}

export function jsonParseSafe(value, fallback) {
  if (value == null) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
