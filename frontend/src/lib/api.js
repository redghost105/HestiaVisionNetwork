const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${body}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  health: () => request('/health'),

  listPeople: () => request('/people'),
  getPerson: (id) => request(`/people/${id}`),
  createPerson: (data) =>
    request('/people', { method: 'POST', body: JSON.stringify(data) }),
  updatePerson: (id, data) =>
    request(`/people/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePerson: (id) => request(`/people/${id}`, { method: 'DELETE' }),
  onboardPerson: (id, data) =>
    request(`/people/${id}/onboard`, { method: 'POST', body: JSON.stringify(data) }),

  listProjects: () => request('/projects'),
  getProject: (id) => request(`/projects/${id}`),
  createProject: (data) =>
    request('/projects', { method: 'POST', body: JSON.stringify(data) }),
  updateProject: (id, data) =>
    request(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),

  listConnections: () => request('/connections'),
  createConnection: (data) =>
    request('/connections', { method: 'POST', body: JSON.stringify(data) }),
  deleteConnection: (id) => request(`/connections/${id}`, { method: 'DELETE' }),
  suggestConnections: (data) =>
    request('/connections/suggest', { method: 'POST', body: JSON.stringify(data) }),

  getNetwork: () => request('/network'),

  llmOnboard: (data) =>
    request('/llm/onboard-person', { method: 'POST', body: JSON.stringify(data) }),
  llmAnalyze: () => request('/llm/analyze-network', { method: 'POST' }),
};
