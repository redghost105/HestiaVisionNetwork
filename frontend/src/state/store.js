import { create } from 'zustand';
import { api } from '../lib/api.js';

export const useStore = create((set, get) => ({
  people: [],
  projects: [],
  connections: [],
  loading: false,
  error: null,
  selection: null, // { type: 'person'|'project', id }
  llmEnabled: false,

  async load() {
    set({ loading: true, error: null });
    try {
      const [health, network] = await Promise.all([api.health(), api.getNetwork()]);
      set({
        llmEnabled: !!health?.llm,
        people: network.people,
        projects: network.projects,
        connections: network.connections,
        loading: false,
      });
    } catch (e) {
      set({ error: e.message, loading: false });
    }
  },

  select(selection) {
    set({ selection });
  },

  async addPerson(data) {
    const person = await api.createPerson(data);
    set((s) => ({ people: [...s.people, person] }));
    return person;
  },

  async updatePerson(id, patch) {
    const updated = await api.updatePerson(id, patch);
    set((s) => ({ people: s.people.map((p) => (p.id === id ? updated : p)) }));
    return updated;
  },

  async deletePerson(id) {
    await api.deletePerson(id);
    set((s) => ({
      people: s.people.filter((p) => p.id !== id),
      connections: s.connections.filter(
        (c) => c.person1Id !== id && c.person2Id !== id
      ),
      selection: s.selection?.id === id ? null : s.selection,
    }));
  },

  async addProject(data) {
    const project = await api.createProject(data);
    set((s) => ({ projects: [...s.projects, project] }));
    return project;
  },

  async updateProject(id, patch) {
    const updated = await api.updateProject(id, patch);
    set((s) => ({ projects: s.projects.map((p) => (p.id === id ? updated : p)) }));
    return updated;
  },

  async deleteProject(id) {
    await api.deleteProject(id);
    set((s) => ({
      projects: s.projects.filter((p) => p.id !== id),
      selection: s.selection?.id === id ? null : s.selection,
    }));
  },

  async addConnection(data) {
    const conn = await api.createConnection(data);
    set((s) => {
      const exists = s.connections.some((c) => c.id === conn.id);
      return { connections: exists ? s.connections : [...s.connections, conn] };
    });
    return conn;
  },

  async deleteConnection(id) {
    await api.deleteConnection(id);
    set((s) => ({ connections: s.connections.filter((c) => c.id !== id) }));
  },

  async suggestAndAddConnections(person) {
    const { suggestions } = await api.suggestConnections({ person });
    const created = [];
    for (const s of suggestions || []) {
      try {
        const c = await get().addConnection({
          person1Id: person.id,
          person2Id: s.personId,
          strength: s.strength,
          reason: s.reason,
          type: s.type || 'llm_suggested',
        });
        created.push(c);
      } catch {}
    }
    return created;
  },
}));
