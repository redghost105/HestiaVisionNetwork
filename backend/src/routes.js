import { Router } from 'express';
import { people, projects, connections } from './repo.js';
import {
  onboardPerson,
  suggestConnections,
  analyzeNetwork,
  isLlmEnabled,
} from './llm.js';

export const router = Router();

router.get('/health', (_req, res) => {
  res.json({ ok: true, llm: isLlmEnabled() });
});

// --- People ---
router.get('/people', (_req, res) => res.json(people.list()));

router.post('/people', (req, res) => {
  if (!req.body?.name) return res.status(400).json({ error: 'name required' });
  const created = people.create(req.body);
  res.status(201).json(created);
});

router.get('/people/:id', (req, res) => {
  const p = people.get(req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  res.json(p);
});

router.put('/people/:id', (req, res) => {
  const updated = people.update(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'not found' });
  res.json(updated);
});

router.delete('/people/:id', (req, res) => {
  const ok = people.remove(req.params.id);
  if (!ok) return res.status(404).json({ error: 'not found' });
  res.status(204).end();
});

router.post('/people/:id/onboard', async (req, res) => {
  const person = people.get(req.params.id);
  if (!person) return res.status(404).json({ error: 'not found' });
  const result = await onboardPerson({
    name: person.name,
    bio: req.body?.bio,
    answers: req.body?.answers,
  });
  const updated = people.update(person.id, {
    description: result.description || person.description,
    skillSets: result.skillSets || person.skillSets,
    offerings: result.offerings || person.offerings,
    metadata: {
      llmGenerated: true,
      onboardingNotes: result.onboardingNotes || '',
    },
  });
  res.json(updated);
});

// --- Projects ---
router.get('/projects', (_req, res) => res.json(projects.list()));

router.post('/projects', (req, res) => {
  if (!req.body?.name) return res.status(400).json({ error: 'name required' });
  const created = projects.create(req.body);
  res.status(201).json(created);
});

router.get('/projects/:id', (req, res) => {
  const p = projects.get(req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  res.json(p);
});

router.put('/projects/:id', (req, res) => {
  const updated = projects.update(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'not found' });
  res.json(updated);
});

router.delete('/projects/:id', (req, res) => {
  const ok = projects.remove(req.params.id);
  if (!ok) return res.status(404).json({ error: 'not found' });
  res.status(204).end();
});

// --- Connections ---
router.get('/connections', (_req, res) => res.json(connections.list()));

router.post('/connections', (req, res) => {
  const { person1Id, person2Id } = req.body || {};
  if (!person1Id || !person2Id) {
    return res.status(400).json({ error: 'person1Id and person2Id required' });
  }
  const created = connections.create(req.body);
  if (!created) return res.status(400).json({ error: 'invalid connection' });
  res.status(201).json(created);
});

router.delete('/connections/:id', (req, res) => {
  const ok = connections.remove(req.params.id);
  if (!ok) return res.status(404).json({ error: 'not found' });
  res.status(204).end();
});

router.post('/connections/suggest', async (req, res) => {
  const { personId } = req.body || {};
  const person = personId ? people.get(personId) : req.body?.person;
  if (!person) return res.status(400).json({ error: 'personId or person required' });
  const others = people.list().filter((p) => p.id !== person.id);
  const suggestions = await suggestConnections({
    person,
    people: others,
    projects: projects.list(),
  });
  res.json({ suggestions });
});

// --- Network ---
router.get('/network', (_req, res) => {
  const p = people.list();
  const pr = projects.list();
  const c = connections.list();
  res.json({ people: p, projects: pr, connections: c });
});

router.get('/network/person/:id', (req, res) => {
  const person = people.get(req.params.id);
  if (!person) return res.status(404).json({ error: 'not found' });
  const conns = connections.list().filter(
    (c) => c.person1Id === person.id || c.person2Id === person.id
  );
  const neighborIds = new Set(
    conns.map((c) => (c.person1Id === person.id ? c.person2Id : c.person1Id))
  );
  const neighbors = people.list().filter((p) => neighborIds.has(p.id));
  const relatedProjects = projects
    .list()
    .filter((p) => person.currentProjects.includes(p.id));
  res.json({ person, neighbors, connections: conns, projects: relatedProjects });
});

router.get('/network/project/:id', (req, res) => {
  const project = projects.get(req.params.id);
  if (!project) return res.status(404).json({ error: 'not found' });
  const members = people.list().filter((p) => project.associatedPeople.includes(p.id));
  res.json({ project, members });
});

// --- LLM ---
router.post('/llm/onboard-person', async (req, res) => {
  const result = await onboardPerson(req.body || {});
  res.json(result);
});

router.post('/llm/suggest-connections', async (req, res) => {
  const { person } = req.body || {};
  if (!person) return res.status(400).json({ error: 'person required' });
  const others = people.list().filter((p) => p.id !== person.id);
  const suggestions = await suggestConnections({
    person,
    people: others,
    projects: projects.list(),
  });
  res.json({ suggestions });
});

router.post('/llm/analyze-network', async (_req, res) => {
  const result = await analyzeNetwork({
    people: people.list(),
    projects: projects.list(),
    connections: connections.list(),
  });
  res.json(result);
});
