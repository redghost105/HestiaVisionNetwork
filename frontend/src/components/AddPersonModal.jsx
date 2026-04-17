import React, { useState } from 'react';
import { useStore } from '../state/store.js';
import { api } from '../lib/api.js';

export default function AddPersonModal({ onClose }) {
  const addPerson = useStore((s) => s.addPerson);
  const suggestAndAddConnections = useStore((s) => s.suggestAndAddConnections);
  const llmEnabled = useStore((s) => s.llmEnabled);

  const [mode, setMode] = useState('manual'); // 'manual' | 'llm'
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [offeringsInput, setOfferingsInput] = useState('');
  const [bio, setBio] = useState('');
  const [busy, setBusy] = useState(false);
  const [llmPreview, setLlmPreview] = useState(null);
  const [error, setError] = useState(null);

  async function runLlm() {
    setBusy(true);
    setError(null);
    try {
      const result = await api.llmOnboard({ name, bio });
      setLlmPreview(result);
      if (result.skillSets) setSkillsInput(result.skillSets.join(', '));
      if (result.offerings) setOfferingsInput(result.offerings.join(', '));
      if (result.description && !description) setDescription(result.description);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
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
        skillSets: parseTags(skillsInput),
        offerings: parseTags(offeringsInput),
        metadata: llmPreview
          ? {
              llmGenerated: true,
              onboardingNotes: llmPreview.onboardingNotes || '',
            }
          : {},
      };
      const person = await addPerson(payload);
      await suggestAndAddConnections(person);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Add person" onClose={onClose}>
      <div className="flex gap-2 mb-4">
        <button
          className={`hv-btn ${mode === 'manual' ? 'hv-btn-primary' : ''}`}
          onClick={() => setMode('manual')}
        >
          Manual
        </button>
        <button
          className={`hv-btn ${mode === 'llm' ? 'hv-btn-primary' : ''}`}
          onClick={() => setMode('llm')}
          disabled={!llmEnabled}
          title={llmEnabled ? '' : 'Set ANTHROPIC_API_KEY for LLM assistance'}
        >
          LLM-assisted {llmEnabled ? '' : '(disabled)'}
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <label className="hv-label">Name</label>
          <input
            className="hv-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ada Lovelace"
            autoFocus
          />
        </div>

        {mode === 'llm' ? (
          <>
            <div>
              <label className="hv-label">Bio / answers</label>
              <textarea
                className="hv-input min-h-[120px]"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell me about yourself: what you do, what you care about, what you can offer..."
              />
            </div>
            <button className="hv-btn hv-btn-primary" onClick={runLlm} disabled={busy || !bio}>
              {busy ? 'Thinking…' : 'Extract with Claude'}
            </button>
            {llmPreview && (
              <div className="text-xs text-hv-muted">
                Preview applied. Review and edit below before saving.
              </div>
            )}
          </>
        ) : null}

        <div>
          <label className="hv-label">Description</label>
          <textarea
            className="hv-input min-h-[64px]"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short bio / about"
          />
        </div>

        <div>
          <label className="hv-label">Skills (comma-separated)</label>
          <input
            className="hv-input"
            value={skillsInput}
            onChange={(e) => setSkillsInput(e.target.value)}
            placeholder="react, systems design, facilitation"
          />
        </div>

        <div>
          <label className="hv-label">Offerings (comma-separated)</label>
          <input
            className="hv-input"
            value={offeringsInput}
            onChange={(e) => setOfferingsInput(e.target.value)}
            placeholder="mentorship, design critique, funding intros"
          />
        </div>

        {error && <div className="text-sm text-hv-red">{error}</div>}
      </div>

      <div className="flex justify-end gap-2 mt-6">
        <button className="hv-btn" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button className="hv-btn hv-btn-primary" onClick={onSave} disabled={busy}>
          {busy ? 'Saving…' : 'Save & suggest connections'}
        </button>
      </div>
    </Modal>
  );
}

function parseTags(s) {
  return (s || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

export function Modal({ title, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="hv-panel w-full max-w-xl p-6 max-h-[90vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          <button className="hv-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
