import { v4 as uuid } from 'uuid';
import { db, jsonParseSafe } from './db.js';

const now = () => new Date().toISOString();

function rowToPerson(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    skillSets: jsonParseSafe(row.skill_sets, []),
    offerings: jsonParseSafe(row.offerings, []),
    currentProjects: jsonParseSafe(row.current_projects, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    metadata: {
      llmGenerated: !!row.llm_generated,
      onboardingNotes: row.onboarding_notes || '',
    },
  };
}

function rowToProject(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    documents: jsonParseSafe(row.documents, []),
    progress: row.progress || 0,
    nextSteps: jsonParseSafe(row.next_steps, []),
    status: row.status || 'planning',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    metadata: {
      llmGenerated: !!row.llm_generated,
      goals: jsonParseSafe(row.goals, []),
    },
  };
}

function rowToConnection(row) {
  if (!row) return null;
  return {
    id: row.id,
    person1Id: row.person1_id,
    person2Id: row.person2_id,
    strength: row.strength,
    reason: row.reason || '',
    type: row.type || 'manual',
    createdAt: row.created_at,
    confirmedAt: row.confirmed_at,
  };
}

// People
export const people = {
  list() {
    const rows = db.prepare('SELECT * FROM people ORDER BY created_at ASC').all();
    return rows.map(rowToPerson).map((p) => withProjects(p));
  },
  get(id) {
    const row = db.prepare('SELECT * FROM people WHERE id = ?').get(id);
    const person = rowToPerson(row);
    return person ? withProjects(person) : null;
  },
  create(input) {
    const id = input.id || uuid();
    const ts = now();
    db.prepare(
      `INSERT INTO people (id, name, description, skill_sets, offerings, current_projects, created_at, updated_at, llm_generated, onboarding_notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      input.name,
      input.description || '',
      JSON.stringify(input.skillSets || []),
      JSON.stringify(input.offerings || []),
      JSON.stringify(input.currentProjects || []),
      ts,
      ts,
      input.metadata?.llmGenerated ? 1 : 0,
      input.metadata?.onboardingNotes || ''
    );
    linkPersonProjects(id, input.currentProjects || []);
    return this.get(id);
  },
  update(id, patch) {
    const existing = this.get(id);
    if (!existing) return null;
    const merged = {
      ...existing,
      ...patch,
      metadata: { ...existing.metadata, ...(patch.metadata || {}) },
    };
    db.prepare(
      `UPDATE people SET name=?, description=?, skill_sets=?, offerings=?, current_projects=?, updated_at=?, llm_generated=?, onboarding_notes=? WHERE id=?`
    ).run(
      merged.name,
      merged.description || '',
      JSON.stringify(merged.skillSets || []),
      JSON.stringify(merged.offerings || []),
      JSON.stringify(merged.currentProjects || []),
      now(),
      merged.metadata?.llmGenerated ? 1 : 0,
      merged.metadata?.onboardingNotes || '',
      id
    );
    if (patch.currentProjects) {
      db.prepare('DELETE FROM person_projects WHERE person_id = ?').run(id);
      linkPersonProjects(id, patch.currentProjects);
    }
    return this.get(id);
  },
  remove(id) {
    const info = db.prepare('DELETE FROM people WHERE id = ?').run(id);
    return info.changes > 0;
  },
};

function linkPersonProjects(personId, projectIds) {
  const stmt = db.prepare(
    'INSERT OR IGNORE INTO person_projects (person_id, project_id) VALUES (?, ?)'
  );
  for (const pid of projectIds) stmt.run(personId, pid);
}

function withProjects(person) {
  const rows = db
    .prepare('SELECT project_id FROM person_projects WHERE person_id = ?')
    .all(person.id);
  const ids = rows.map((r) => r.project_id);
  const merged = Array.from(new Set([...(person.currentProjects || []), ...ids]));
  return { ...person, currentProjects: merged };
}

// Projects
export const projects = {
  list() {
    const rows = db.prepare('SELECT * FROM projects ORDER BY created_at ASC').all();
    return rows.map(rowToProject).map((p) => withPeople(p));
  },
  get(id) {
    const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
    const project = rowToProject(row);
    return project ? withPeople(project) : null;
  },
  create(input) {
    const id = input.id || uuid();
    const ts = now();
    db.prepare(
      `INSERT INTO projects (id, name, description, documents, progress, next_steps, status, created_at, updated_at, llm_generated, goals)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      input.name,
      input.description || '',
      JSON.stringify(input.documents || []),
      input.progress || 0,
      JSON.stringify(input.nextSteps || []),
      input.status || 'planning',
      ts,
      ts,
      input.metadata?.llmGenerated ? 1 : 0,
      JSON.stringify(input.metadata?.goals || [])
    );
    if (Array.isArray(input.associatedPeople)) {
      const stmt = db.prepare(
        'INSERT OR IGNORE INTO person_projects (person_id, project_id) VALUES (?, ?)'
      );
      for (const pid of input.associatedPeople) stmt.run(pid, id);
    }
    return this.get(id);
  },
  update(id, patch) {
    const existing = this.get(id);
    if (!existing) return null;
    const merged = {
      ...existing,
      ...patch,
      metadata: { ...existing.metadata, ...(patch.metadata || {}) },
    };
    db.prepare(
      `UPDATE projects SET name=?, description=?, documents=?, progress=?, next_steps=?, status=?, updated_at=?, llm_generated=?, goals=? WHERE id=?`
    ).run(
      merged.name,
      merged.description || '',
      JSON.stringify(merged.documents || []),
      merged.progress || 0,
      JSON.stringify(merged.nextSteps || []),
      merged.status || 'planning',
      now(),
      merged.metadata?.llmGenerated ? 1 : 0,
      JSON.stringify(merged.metadata?.goals || []),
      id
    );
    if (Array.isArray(patch.associatedPeople)) {
      db.prepare('DELETE FROM person_projects WHERE project_id = ?').run(id);
      const stmt = db.prepare(
        'INSERT OR IGNORE INTO person_projects (person_id, project_id) VALUES (?, ?)'
      );
      for (const pid of patch.associatedPeople) stmt.run(pid, id);
    }
    return this.get(id);
  },
  remove(id) {
    const info = db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    return info.changes > 0;
  },
};

function withPeople(project) {
  const rows = db
    .prepare('SELECT person_id FROM person_projects WHERE project_id = ?')
    .all(project.id);
  return { ...project, associatedPeople: rows.map((r) => r.person_id) };
}

// Connections
export const connections = {
  list() {
    const rows = db.prepare('SELECT * FROM connections ORDER BY created_at ASC').all();
    return rows.map(rowToConnection);
  },
  get(id) {
    const row = db.prepare('SELECT * FROM connections WHERE id = ?').get(id);
    return rowToConnection(row);
  },
  create(input) {
    const [p1, p2] = [input.person1Id, input.person2Id].sort();
    if (p1 === p2) return null;
    const id = input.id || uuid();
    const ts = now();
    try {
      db.prepare(
        `INSERT INTO connections (id, person1_id, person2_id, strength, reason, type, created_at, confirmed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        p1,
        p2,
        input.strength ?? 0.5,
        input.reason || '',
        input.type || 'manual',
        ts,
        input.confirmedAt ?? ts
      );
      return this.get(id);
    } catch (e) {
      // Unique violation - return existing
      const existing = db
        .prepare('SELECT * FROM connections WHERE person1_id=? AND person2_id=?')
        .get(p1, p2);
      return rowToConnection(existing);
    }
  },
  remove(id) {
    const info = db.prepare('DELETE FROM connections WHERE id = ?').run(id);
    return info.changes > 0;
  },
};
