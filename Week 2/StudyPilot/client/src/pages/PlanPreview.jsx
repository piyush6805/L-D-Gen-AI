import React, { useRef, useState } from 'react';
import { api } from '../services/api.js';
export default function PlanPreview({ goals, run }) {
  const [goalId, setGoal] = useState(''), [preview, setPreview] = useState(null);
  const [draft, setDraft] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const request = useRef(0);
  function select(id) {
    request.current++; setGoal(id); setPreview(null); setDraft(''); setError(''); setBusy(false);
  }
  async function generate() {
    const token = ++request.current;
    setBusy(true); setError(''); setPreview(null);
    try {
      const result = await api('/plans/preview', 'POST', { goalId });
      if (token === request.current) { setPreview(result); setDraft(result.generatedPlan); }
    } catch (e) { if (token === request.current) setError(e.message); }
    finally { if (token === request.current) setBusy(false); }
  }
  async function confirm() {
    setBusy(true); setError('');
    try {
      if (await run('/plans/confirm', 'POST', { goalId, goalVersion: preview.goalVersion, generatedPlan: draft })) {
        setPreview(null); setDraft('');
      } else setError('Save failed. If the goal changed, generate a fresh preview.');
    } finally { setBusy(false); }
  }
  return <section className="panel">
    <h2>AI plan preview</h2>
    <label>Study goal<select value={goalId} disabled={busy} onChange={e => select(e.target.value)}>
      <option value="">Select a goal</option>{goals.map(g => <option key={g._id} value={g._id}>{g.subject}</option>)}
    </select></label>
    <button disabled={!goalId || busy} onClick={generate}>{busy ? 'Working…' : preview ? 'Regenerate' : 'Preview plan'}</button>
    {error && <p role="alert" className="error">{error}</p>}
    {preview && <div>
      <p>{preview.days} days · {preview.availableHours} hours · Preview only</p>
      <label>Review and edit draft<textarea value={draft} maxLength={50000} onChange={e => setDraft(e.target.value)} /></label>
      <button disabled={busy || !draft.trim()} onClick={confirm}>Confirm and save</button>
    </div>}
  </section>;
}
