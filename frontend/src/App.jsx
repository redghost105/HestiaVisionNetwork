import React, { useEffect, useState } from 'react';
import NetworkGraph from './components/NetworkGraph.jsx';
import DetailPanel from './components/DetailPanel.jsx';
import AddPersonModal from './components/AddPersonModal.jsx';
import AddProjectModal from './components/AddProjectModal.jsx';
import InsightsPanel from './components/InsightsPanel.jsx';
import { useStore } from './state/store.js';

export default function App() {
  const load = useStore((s) => s.load);
  const loading = useStore((s) => s.loading);
  const error = useStore((s) => s.error);
  const people = useStore((s) => s.people);
  const projects = useStore((s) => s.projects);
  const connections = useStore((s) => s.connections);
  const llmEnabled = useStore((s) => s.llmEnabled);

  const [showPerson, setShowPerson] = useState(false);
  const [showProject, setShowProject] = useState(false);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="h-full flex flex-col">
      <header className="flex items-center justify-between px-4 py-3 border-b border-hv-border bg-hv-panel">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-hv-accent" />
          <h1 className="text-base font-semibold text-white tracking-tight">
            Hestia Vision Network
          </h1>
          <span className="text-xs text-hv-muted">
            {people.length} people · {projects.length} projects · {connections.length} connections
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`text-xs px-2 py-0.5 rounded border ${
              llmEnabled
                ? 'text-hv-gold border-hv-gold/40'
                : 'text-hv-muted border-hv-border'
            }`}
          >
            Claude {llmEnabled ? 'online' : 'offline'}
          </span>
          <button className="hv-btn" onClick={() => setShowPerson(true)}>
            + Person
          </button>
          <button className="hv-btn hv-btn-primary" onClick={() => setShowProject(true)}>
            + Project
          </button>
        </div>
      </header>

      {error && (
        <div className="bg-hv-red/20 text-hv-red text-sm px-4 py-2 border-b border-hv-red/30">
          {error}
        </div>
      )}

      <main className="flex-1 grid grid-cols-[1fr_360px] min-h-0">
        <section className="relative min-h-0 bg-hv-bg">
          {loading && (
            <div className="absolute top-4 left-4 text-xs text-hv-muted">
              Loading network…
            </div>
          )}
          {!loading && people.length === 0 && projects.length === 0 && (
            <EmptyState
              onAddPerson={() => setShowPerson(true)}
              onAddProject={() => setShowProject(true)}
            />
          )}
          <NetworkGraph />
          <Legend />
        </section>
        <aside className="border-l border-hv-border p-3 space-y-3 overflow-auto bg-hv-bg">
          <DetailPanel />
          <InsightsPanel />
        </aside>
      </main>

      {showPerson && <AddPersonModal onClose={() => setShowPerson(false)} />}
      {showProject && <AddProjectModal onClose={() => setShowProject(false)} />}
    </div>
  );
}

function EmptyState({ onAddPerson, onAddProject }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="hv-panel p-6 max-w-md text-center pointer-events-auto">
        <h2 className="text-lg text-white font-semibold mb-1">Your network is empty.</h2>
        <p className="text-sm text-hv-muted mb-4">
          Start by adding a person or a project. Hestia will map skills, offerings,
          and suggest connections as your network grows.
        </p>
        <div className="flex justify-center gap-2">
          <button className="hv-btn" onClick={onAddPerson}>
            + Add person
          </button>
          <button className="hv-btn hv-btn-primary" onClick={onAddProject}>
            + Add project
          </button>
        </div>
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="absolute bottom-3 left-3 hv-panel px-3 py-2 text-xs text-hv-muted space-y-1">
      <div className="flex items-center gap-2">
        <span className="inline-block w-3 h-3 rounded-full bg-hv-accent" />
        Project
      </div>
      <div className="flex items-center gap-2">
        <span
          className="inline-block w-3 h-3 rounded-full"
          style={{ background: '#1b1f2e', border: '1px solid #b88c8c' }}
        />
        Person
      </div>
      <div className="flex items-center gap-2">
        <span className="inline-block w-4 border-t border-hv-accent" />
        Connection
      </div>
      <div className="flex items-center gap-2">
        <span className="inline-block w-4 border-t border-hv-border" />
        Membership
      </div>
    </div>
  );
}
