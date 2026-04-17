import React, { useState } from 'react';
import { api } from '../lib/api.js';
import { useStore } from '../state/store.js';

export default function InsightsPanel() {
  const llmEnabled = useStore((s) => s.llmEnabled);
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      setData(await api.llmAnalyze());
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="hv-panel p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs uppercase tracking-wider text-hv-muted">Network insights</div>
        <button className="hv-btn text-xs" onClick={run} disabled={busy}>
          {busy ? 'Analyzing…' : 'Analyze'}
        </button>
      </div>
      {!llmEnabled && (
        <div className="text-xs text-hv-muted">
          Set ANTHROPIC_API_KEY in backend/.env for richer analysis.
        </div>
      )}
      {error && <div className="text-sm text-hv-red">{error}</div>}
      {data && (
        <div className="space-y-2 text-sm">
          {data.summary && <p className="text-hv-text">{data.summary}</p>}
          {Array.isArray(data.insights) && data.insights.length > 0 && (
            <ul className="list-disc list-inside text-hv-text space-y-0.5">
              {data.insights.map((i, idx) => (
                <li key={idx}>{i}</li>
              ))}
            </ul>
          )}
          {Array.isArray(data.skillGaps) && data.skillGaps.length > 0 && (
            <div>
              <div className="hv-label mt-2">Skill gaps</div>
              {data.skillGaps.map((s) => (
                <span key={s} className="hv-tag">{s}</span>
              ))}
            </div>
          )}
          {Array.isArray(data.opportunities) && data.opportunities.length > 0 && (
            <div>
              <div className="hv-label mt-2">Opportunities</div>
              <ul className="list-disc list-inside text-hv-text space-y-0.5">
                {data.opportunities.map((o, idx) => (
                  <li key={idx}>{o}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
