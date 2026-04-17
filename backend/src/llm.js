import Anthropic from '@anthropic-ai/sdk';

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6';

let client = null;
function getClient() {
  if (client) return client;
  if (!process.env.ANTHROPIC_API_KEY) return null;
  client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

export function isLlmEnabled() {
  return !!process.env.ANTHROPIC_API_KEY;
}

function extractJson(text) {
  if (!text) return null;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : text;
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
}

async function askClaude(system, userMessage) {
  const c = getClient();
  if (!c) throw new Error('ANTHROPIC_API_KEY not set');
  const resp = await c.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system,
    messages: [{ role: 'user', content: userMessage }],
  });
  const text = resp.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('\n');
  return text;
}

// LLM-assisted onboarding: extract structured skills/offerings from free text
export async function onboardPerson({ name, bio, answers }) {
  if (!isLlmEnabled()) {
    return heuristicOnboard({ name, bio, answers });
  }
  const system =
    'You help onboard members of a collaboration network. Given a person\'s bio or answers, extract their skills, offerings, and a refined description. Return ONLY valid JSON with this shape: {"description": string, "skillSets": string[], "offerings": string[], "onboardingNotes": string}. Keep each tag to 1-4 words. Return 3-8 skills and 2-6 offerings.';
  const userMessage = `Name: ${name || 'unknown'}\n\nBio / answers:\n${bio || ''}\n${answers || ''}`;
  try {
    const text = await askClaude(system, userMessage);
    const parsed = extractJson(text);
    if (parsed) return parsed;
  } catch (e) {
    console.warn('LLM onboard failed:', e.message);
  }
  return heuristicOnboard({ name, bio, answers });
}

function heuristicOnboard({ name, bio, answers }) {
  const text = `${bio || ''}\n${answers || ''}`.toLowerCase();
  const skillKeywords = [
    'react', 'node', 'python', 'design', 'writing', 'research', 'ai', 'ml',
    'product', 'marketing', 'strategy', 'data', 'sql', 'devops', 'ux', 'ui',
    'community', 'facilitation', 'fundraising', 'storytelling',
  ];
  const skillSets = skillKeywords.filter((k) => text.includes(k));
  const offerings = [];
  if (text.includes('mentor')) offerings.push('mentorship');
  if (text.includes('fund')) offerings.push('funding intros');
  if (text.includes('build') || text.includes('engineer')) offerings.push('engineering help');
  if (text.includes('write')) offerings.push('writing');
  return {
    description: (bio || '').slice(0, 240),
    skillSets: skillSets.slice(0, 6),
    offerings,
    onboardingNotes: 'Generated without LLM (no API key configured).',
  };
}

// Suggest connections for a new person based on overlap + LLM reasoning
export async function suggestConnections({ person, people, projects }) {
  const heuristic = heuristicConnections(person, people);
  if (!isLlmEnabled()) return heuristic;

  const system =
    'You suggest meaningful connections in a collaboration network. Given a new person and existing members, return ONLY valid JSON: {"suggestions": [{"personId": string, "strength": number (0-1), "reason": string, "type": "skill_overlap" | "project" | "llm_suggested"}]}. Return at most 5 suggestions. Only suggest when there is real overlap.';
  const payload = {
    newPerson: {
      name: person.name,
      description: person.description,
      skillSets: person.skillSets,
      offerings: person.offerings,
    },
    existingPeople: people.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      skillSets: p.skillSets,
      offerings: p.offerings,
    })),
    projects: projects.map((p) => ({ id: p.id, name: p.name, description: p.description })),
  };
  try {
    const text = await askClaude(system, JSON.stringify(payload));
    const parsed = extractJson(text);
    if (parsed?.suggestions) return parsed.suggestions;
  } catch (e) {
    console.warn('LLM suggestConnections failed:', e.message);
  }
  return heuristic;
}

function heuristicConnections(person, others) {
  const mySkills = new Set((person.skillSets || []).map((s) => s.toLowerCase()));
  const myOfferings = new Set((person.offerings || []).map((s) => s.toLowerCase()));
  const results = [];
  for (const other of others) {
    if (other.id === person.id) continue;
    const theirSkills = new Set((other.skillSets || []).map((s) => s.toLowerCase()));
    const overlap = [...mySkills].filter((s) => theirSkills.has(s));
    const offeringMatch = [...myOfferings].filter((o) => theirSkills.has(o));
    const total = overlap.length + offeringMatch.length;
    if (total > 0) {
      const reasonParts = [];
      if (overlap.length) reasonParts.push(`shared skills: ${overlap.join(', ')}`);
      if (offeringMatch.length) reasonParts.push(`offering matches: ${offeringMatch.join(', ')}`);
      results.push({
        personId: other.id,
        strength: Math.min(1, 0.3 + 0.2 * total),
        reason: reasonParts.join('; '),
        type: 'skill_overlap',
      });
    }
  }
  results.sort((a, b) => b.strength - a.strength);
  return results.slice(0, 5);
}

export async function analyzeNetwork({ people, projects, connections }) {
  if (!isLlmEnabled()) {
    return {
      summary: `Network of ${people.length} people across ${projects.length} projects with ${connections.length} connections.`,
      insights: ['Add ANTHROPIC_API_KEY for deeper network analysis.'],
    };
  }
  const system =
    'You analyze collaboration networks. Return ONLY valid JSON: {"summary": string, "insights": string[], "skillGaps": string[], "opportunities": string[]}. Be specific and actionable.';
  const payload = {
    people: people.map((p) => ({ name: p.name, skillSets: p.skillSets, offerings: p.offerings })),
    projects: projects.map((p) => ({ name: p.name, status: p.status, nextSteps: p.nextSteps })),
    connectionCount: connections.length,
  };
  try {
    const text = await askClaude(system, JSON.stringify(payload));
    return (
      extractJson(text) || {
        summary: 'Analysis unavailable',
        insights: [],
      }
    );
  } catch (e) {
    return { summary: 'Analysis failed', insights: [e.message] };
  }
}
