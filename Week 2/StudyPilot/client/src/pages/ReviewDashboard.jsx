import React, { useEffect, useState } from 'react';
import { api } from '../services/api.js';
const defaultCriteria = 'Functionality: Features meet requirements\nValidation: Inputs are checked\nError handling: Failures are handled\nCode organization: Code is clear and modular';
export default function ReviewDashboard() {
  const [rubrics, setRubrics] = useState([]), [submissions, setSubmissions] = useState([]), [id, setId] = useState('');
  const [title, setTitle] = useState(''), [criteria, setCriteria] = useState(defaultCriteria), [instructions, setInstructions] = useState('');
  const [rubricId, setRubric] = useState(''), [projectName, setName] = useState(''), [summary, setSummary] = useState(''), [codeExcerpt, setCode] = useState('');
  const [reviews, setReviews] = useState([]), [edits, setEdits] = useState({}), [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function load() { const [r, s] = await Promise.all([api('/rubrics'), api('/submissions')]); setRubrics(r); setSubmissions(s); }
  useEffect(() => { load().catch(e => setError(e.message)); }, []);
  async function refreshReviews() {
    const r = id ? await api('/submissions/' + id + '/reviews') : [];
    setReviews(r); setEdits(Object.fromEntries(r.map(x => [x._id, x.finalFeedback || x.draftFeedback])));
  }
  useEffect(() => { let active = true; setReviews([]);
    if (id) api('/submissions/' + id + '/reviews').then(r => {
      if (active) { setReviews(r); setEdits(Object.fromEntries(r.map(x => [x._id, x.finalFeedback || x.draftFeedback]))); }
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [id]);
  async function action(fn) { setBusy(true); setError(''); try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(false); } }
  return <><h1>Project review dashboard</h1>{error && <p role="alert" className="error">{error}</p>}
    <section className="panel"><h2>Create rubric</h2><form onSubmit={e => { e.preventDefault(); action(async () => {
      const items = criteria.split('\n').filter(Boolean).map(line => { const i = line.indexOf(':'); return { name: line.slice(0, i).trim(), description: line.slice(i + 1).trim() }; });
      const r = await api('/rubrics', 'POST', { title, criteria: items, assignmentInstructions: instructions });
      await load(); setRubric(r._id); setTitle('');
    }); }}>
      <label>Title<input required value={title} onChange={e => setTitle(e.target.value)} /></label>
      <label>Criteria, name: description per line<textarea required value={criteria} onChange={e => setCriteria(e.target.value)} /></label>
      <label>Assignment instructions<textarea required value={instructions} onChange={e => setInstructions(e.target.value)} /></label>
      <button disabled={busy}>Save rubric</button>
    </form></section>
    <section className="panel"><h2>Create synthetic submission</h2><form onSubmit={e => { e.preventDefault(); action(async () => {
      const s = await api('/submissions', 'POST', { rubricId, projectName, summary, codeExcerpt });
      await load(); setId(s._id); setName(''); setSummary(''); setCode('');
    }); }}>
      <label>Rubric<select required value={rubricId} onChange={e => setRubric(e.target.value)}><option value="">Select rubric</option>
        {rubrics.map(r => <option key={r._id} value={r._id}>{r.title}</option>)}</select></label>
      <label>Project name<input required value={projectName} onChange={e => setName(e.target.value)} /></label>
      <label>Summary<textarea required value={summary} onChange={e => setSummary(e.target.value)} /></label>
      <label>Code excerpt (optional)<textarea value={codeExcerpt} onChange={e => setCode(e.target.value)} /></label>
      <button disabled={busy}>Save submission</button>
    </form></section>
    <section className="panel"><h2>Review submission</h2>
      <label>Submission<select value={id} disabled={busy} onChange={e => setId(e.target.value)}><option value="">Select submission</option>
        {submissions.map(s => <option key={s._id} value={s._id}>{s.projectName} · {s.status}</option>)}</select></label>
      <button disabled={!id || busy} onClick={() => action(async () => {
        await api('/submissions/' + id + '/reviews', 'POST', {}); await refreshReviews();
      })}>Generate draft</button>
      {reviews.map(r => <article key={r._id}><h2>{r.status}</h2><p className="notes">{r.draftFeedback}</p>
        {r.status === 'draft' ? <><label>Edit final feedback<textarea value={edits[r._id] || ''} onChange={e => setEdits({ ...edits, [r._id]: e.target.value })} /></label>
          <button disabled={busy || !edits[r._id]?.trim()} onClick={() => action(async () => {
            await api('/reviews/' + r._id + '/approve', 'PATCH', { finalFeedback: edits[r._id] }); await refreshReviews(); await load();
          })}>Approve feedback</button></> : <p className="notes">{r.finalFeedback}</p>}
      </article>)}
    </section>
  </>;
}
