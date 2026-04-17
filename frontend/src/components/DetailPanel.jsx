import React, { useMemo, useState } from 'react';
import { useStore } from '../state/store.js';

export default function DetailPanel() {
  const selection = useStore((s) => s.selection);
  const people = useStore((s) => s.people);
  const projects = useStore((s) => s.projects);
  const connections = useStore((s) => s.connections);
  const select = useStore((s) => s.select);

  if (!selection) {
    return (
      <div className="hv-panel p-4 text-sm text-hv-muted">
        Select a bubble to see details.
      </div>
    );
  }

  if (selection.type === 'person') {
    const person = people.find((p) => p.id === selection.id);
    if (!person) return null;
    return <PersonDetail person={person} />;
  }

  if (selection.type === 'project') {
    const project = projects.find((p) => p.id === selection.id);
    if (!project) return null;
    return <ProjectDetail project={project} />;
  }

  return null;
}

function PersonDetail({ person }) {
  const people = useStore((s) => s.people);
  const projects = useStore((s) => s.projects);
  const connections = useStore((s) => s.connections);
  const deletePerson = useStore((s) => s.deletePerson);
  const select = useStore((s) => s.select);

  const neighbors = useMemo(() => {
    return connections
      .filter((c) => c.person1Id === person.id || c.person2Id === person.id)
      .map((c) => {
        const otherId = c.person1Id === person.id ? c.person2Id : c.person1Id;
        const other = people.find((p) => p.id === otherId);
        return { conn: c, other };
      })
      .filter((x) => x.other);
  }, [connections, people, person.id]);

  const personProjects = projects.filter((p) => person.currentProjects.includes(p.id));

  return (
    <div className="hv-panel p-4 space-y-4">
      <header className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xs uppercase tracking-wider text-hv-muted">Person</div>
          <h2 className="text-xl font-semibold text-white">{person.name}</h2>
        </div>
        <button
          className="hv-btn text-xs"
          onClick={() => {
            if (confirm(`Remove ${person.name}?`)) deletePerson(person.id);
          }}
        >
          remove
        </button>
      </header>

      {person.description && (
        <p className="text-sm text-hv-text leading-relaxed">{person.description}</p>
      )}

      <Section title="Skills">
        {person.skillSets?.length ? (
          person.skillSets.map((s) => <span key={s} className="hv-tag">{s}</span>)
        ) : (
          <div className="text-xs text-hv-muted">None listed</div>
        )}
      </Section>

      <Section title="Offerings">
        {person.offerings?.length ? (
          person.offerings.map((s) => (
            <span key={s} className="hv-tag hv-tag-gold">{s}</span>
          ))
        ) : (
          <div className="text-xs text-hv-muted">None listed</div>
        )}
      </Section>

      <Section title="Current projects">
        {personProjects.length ? (
          <ul className="space-y-1">
            {personProjects.map((p) => (
              <li key={p.id}>
                <button
                  className="text-sm text-hv-rose hover:text-hv-gold"
                  onClick={() => select({ type: 'project', id: p.id })}
                >
                  {p.name}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-xs text-hv-muted">No projects yet</div>
        )}
      </Section>

      <Section title={`Connections (${neighbors.length})`}>
        {neighbors.length ? (
          <ul className="space-y-1.5">
            {neighbors.map(({ conn, other }) => (
              <li key={conn.id} className="text-sm">
                <button
                  className="text-hv-rose hover:text-hv-gold"
                  onClick={() => select({ type: 'person', id: other.id })}
                >
                  {other.name}
                </button>
                {conn.reason && (
                  <span className="text-xs text-hv-muted"> — {conn.reason}</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-xs text-hv-muted">No connections</div>
        )}
      </Section>
    </div>
  );
}

function ProjectDetail({ project }) {
  const people = useStore((s) => s.people);
  const select = useStore((s) => s.select);
  const deleteProject = useStore((s) => s.deleteProject);
  const updateProject = useStore((s) => s.updateProject);
  const [progress, setProgress] = useState(project.progress);

  React.useEffect(() => setProgress(project.progress), [project.id, project.progress]);

  const members = people.filter((p) => project.associatedPeople.includes(p.id));

  async function onSaveProgress() {
    await updateProject(project.id, { progress: Number(progress) });
  }

  return (
    <div className="hv-panel p-4 space-y-4">
      <header className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xs uppercase tracking-wider text-hv-muted">Project</div>
          <h2 className="text-xl font-semibold text-white">{project.name}</h2>
          <div className="text-xs mt-1">
            <span className="hv-tag">{project.status}</span>
          </div>
        </div>
        <button
          className="hv-btn text-xs"
          onClick={() => {
            if (confirm(`Remove ${project.name}?`)) deleteProject(project.id);
          }}
        >
          remove
        </button>
      </header>

      {project.description && (
        <p className="text-sm text-hv-text leading-relaxed">{project.description}</p>
      )}

      <Section title="Progress">
        <div className="flex items-center gap-2">
          <input
            type="range"
            min="0"
            max="100"
            value={progress}
            onChange={(e) => setProgress(e.target.value)}
            onMouseUp={onSaveProgress}
            onTouchEnd={onSaveProgress}
            className="flex-1 accent-hv-accent"
          />
          <span className="text-sm text-hv-gold w-10 text-right">{progress}%</span>
        </div>
      </Section>

      <Section title="Next steps">
        {project.nextSteps?.length ? (
          <ul className="list-disc list-inside text-sm text-hv-text space-y-0.5">
            {project.nextSteps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        ) : (
          <div className="text-xs text-hv-muted">None</div>
        )}
      </Section>

      <Section title="Documents">
        {project.documents?.length ? (
          <ul className="space-y-1">
            {project.documents.map((d, i) => (
              <li key={i}>
                <a
                  href={d.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-hv-rose hover:text-hv-gold underline decoration-dotted"
                >
                  {d.title || d.url}
                </a>
                {d.type && (
                  <span className="text-xs text-hv-muted ml-2">({d.type})</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-xs text-hv-muted">No documents attached</div>
        )}
      </Section>

      <Section title={`People (${members.length})`}>
        {members.length ? (
          <ul className="space-y-1">
            {members.map((m) => (
              <li key={m.id}>
                <button
                  className="text-sm text-hv-rose hover:text-hv-gold"
                  onClick={() => select({ type: 'person', id: m.id })}
                >
                  {m.name}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-xs text-hv-muted">No members yet</div>
        )}
      </Section>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-hv-muted mb-2">{title}</div>
      <div>{children}</div>
    </div>
  );
}
