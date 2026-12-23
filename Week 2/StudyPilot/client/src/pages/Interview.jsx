import React, { useEffect, useState } from 'react';
import { api } from '../services/api.js';
export default function Interview() {
  const [profiles, setProfiles] = useState([]), [id, setId] = useState('');
  const [role, setRole] = useState(''), [level, setLevel] = useState('Beginner'), [topics, setTopics] = useState('');
  const [count, setCount] = useState(5), [questions, setQuestions] = useState(''), [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(''), [reviews, setReviews] = useState([]), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  async function loadProfiles() { setProfiles(await api('/profiles')); }
  useEffect(() => { loadProfiles().catch(e => setError(e.message)); }, []);
  useEffect(() => {
    let active = true;
    setReviews([]); setQuestions(''); setQuestion(''); setAnswer('');
    if (id) api('/profiles/' + id + '/reviews').then(r => { if (active) setReviews(r); })
      .catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [id]);
  async function action(fn) {
    setBusy(true); setError('');
    try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <><h1>Interview preparation</h1>{error && <p role="alert" className="error">{error}</p>}
    <section className="panel"><h2>Create profile</h2>
      <form onSubmit={e => { e.preventDefault(); action(async () => {
        const p = await api('/profiles', 'POST', { role, experienceLevel: level, topics: topics.split(',').map(t => t.trim()).filter(Boolean) });
        await loadProfiles(); setId(p._id); setRole(''); setTopics('');
      }); }}>
        <label>Role<input required value={role} onChange={e => setRole(e.target.value)} /></label>
        <label>Level<select value={level} onChange={e => setLevel(e.target.value)}>{['Beginner','Intermediate','Advanced'].map(x => <option key={x}>{x}</option>)}</select></label>
        <label>Topics, comma separated<input required value={topics} onChange={e => setTopics(e.target.value)} /></label>
        <button disabled={busy}>Save profile</button>
      </form>
    </section>
    <section className="panel"><h2>Practice</h2>
      <label>Profile<select value={id} disabled={busy} onChange={e => setId(e.target.value)}>
        <option value="">Select profile</option>{profiles.map(p => <option key={p._id} value={p._id}>{p.role} · {p.experienceLevel}</option>)}
      </select></label>
      <label>Question count<input type="number" min="1" max="10" value={count} onChange={e => setCount(Number(e.target.value))} /></label>
      <button disabled={!id || busy || count < 1 || count > 10} onClick={() => action(async () =>
        setQuestions((await api('/practice/generate', 'POST', { profileId: id, questionCount: count })).questionsText))}>Generate questions</button>
      {questions && <p className="notes">{questions}</p>}
      <form onSubmit={e => { e.preventDefault(); action(async () => {
        await api('/practice/review', 'POST', { profileId: id, question, answer });
        setReviews(await api('/profiles/' + id + '/reviews')); setAnswer('');
      }); }}>
        <label>Question<input required value={question} onChange={e => setQuestion(e.target.value)} /></label>
        <label>Answer<textarea required value={answer} onChange={e => setAnswer(e.target.value)} /></label>
        <button disabled={!id || busy}>Evaluate and save</button>
      </form>
    </section>
    <section className="panel"><h2>Saved feedback</h2>{reviews.map(r => <article key={r._id}>
      <h2>{r.question}</h2><p>{r.answer}</p><p className="notes">{r.feedback}</p></article>)}</section>
  </>;
}
