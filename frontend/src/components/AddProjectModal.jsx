import React, { useState } from 'react';
import { useStore } from '../state/store.js';
import { Modal } from './AddPersonModal.jsx';

export default function AddProjectModal({ onClose }) {
  const addProject = useStore((s) => s.addProject);
  const people = useStore((s) => s.people);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('planning');
  const [nextStepsInput, setNextStepsInput] = useState('');
  const [docsInput, setDocsInput] = useState('');
  const [selectedPeople, setSelectedPeople] = useState(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  function togglePerson(id) {
    setSelectedPeople((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function onSave() {
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        description,
        status,
        nextSteps: nextStepsInput
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        documents: docsInput
          .split('\n')
          .map((line) => {
            const parts = line.split('|').map((x) => x.trim());
            if (!parts[0]) return null;
            return { url: parts[0], title: parts[1] || parts[0], type: parts[2] || 'link' };
          })
          .filter(Boolean),
        associatedPeople: [...selectedPeople],
      };
      await addProject(payload);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Add project" onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="hv-label">Name</label>
          <input
            className="hv-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Commons Garden"
            autoFocus
          />
        </div>
        <div>
          <label className="hv-label">Description</label>
          <textarea
            className="hv-input min-h-[64px]"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div>
          <label className="hv-label">Status</label>
          <select
            className="hv-input"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="planning">planning</option>
            <option value="active">active</option>
            <option value="paused">paused</option>
            <option value="completed">completed</option>
          </select>
        </div>
        <div>
          <label className="hv-label">Next steps (one per line)</label>
          <textarea
            className="hv-input min-h-[64px]"
            value={nextStepsInput}
            onChange={(e) => setNextStepsInput(e.target.value)}
          />
        </div>
        <div>
          <label className="hv-label">Documents (one per line: url | title | type)</label>
          <textarea
            className="hv-input min-h-[64px]"
            value={docsInput}
            onChange={(e) => setDocsInput(e.target.value)}
            placeholder="https://docs.example.com/plan | Plan doc | gdoc"
          />
        </div>
        <div>
          <label className="hv-label">People involved</label>
          {people.length === 0 ? (
            <div className="text-xs text-hv-muted">Add people first.</div>
          ) : (
            <div className="flex flex-wrap gap-2 max-h-40 overflow-auto">
              {people.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePerson(p.id)}
                  className={`hv-btn text-xs ${
                    selectedPeople.has(p.id) ? 'hv-btn-primary' : ''
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {error && <div className="text-sm text-hv-red">{error}</div>}
      </div>

      <div className="flex justify-end gap-2 mt-6">
        <button className="hv-btn" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button className="hv-btn hv-btn-primary" onClick={onSave} disabled={busy}>
          {busy ? 'Saving…' : 'Save project'}
        </button>
      </div>
    </Modal>
  );
}
