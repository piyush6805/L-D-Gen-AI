import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

async function api(path, method = 'GET', body) {
  const res = await fetch('/api' + path, { method, headers: { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed.');
  return data;
}
const fresh = () => ({ id: crypto.randomUUID(), title: 'New chat', messages: [] });

function ChatWorkspace({ persistent }) {
  const [initial] = useState(fresh);
  const [active, setActive] = useState(initial.id), [chats, setChats] = useState(() => [initial]);
  const [saved, setSaved] = useState([]), [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const current = chats.find(c => c.id === active);
  useEffect(() => {
    let live = true;
    if (persistent) api('/conversations').then(rows => { if (live) setSaved(rows); })
      .catch(e => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [persistent]);
  function newChat() {
    const chat = fresh();
    setChats(prev => [chat, ...prev]); setActive(chat.id); setPrompt(''); setError('');
  }
  async function open(id) {
    setError('');
    if (chats.some(c => c.id === id)) { setActive(id); setPrompt(''); return; }
    if (!persistent) return;
    setBusy(true);
    try {
      const result = await api('/conversations/' + id + '/messages');
      const title = saved.find(c => c.id === id)?.title || 'Chat';
      setChats(prev => [...prev, { id, title, messages: result.messages }]);
      setActive(id); setPrompt('');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function send(e) {
    e.preventDefault();
    const text = prompt.trim(), id = active;
    if (!text || busy) return;
    setBusy(true); setError('');
    try {
      const result = await api(persistent ? '/ai/chat' : '/tutor/chat', 'POST', { conversationId: id, prompt: text });
      if (result.conversationId !== id || !result.response?.trim()) throw new Error('Invalid tutor response.');
      setChats(prev => prev.map(c => c.id === id ? { ...c,
        title: c.messages.length ? c.title : text.slice(0, 100),
        messages: [...c.messages, { role: 'user', content: text }, { role: 'assistant', content: result.response }],
      } : c));
      setPrompt('');
      if (persistent) {
        try { setSaved(await api('/conversations')); } catch (e) { setError('Reply saved. List refresh failed: ' + e.message); }
      }
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function clear() {
    setBusy(true); setError('');
    try {
      await api('/tutor/conversations/' + active, 'DELETE');
      setChats(prev => prev.map(c => c.id === active ? { ...c, title: 'New chat', messages: [] } : c));
      setPrompt('');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const list = persistent ? [...chats.map(({ id, title }) => ({ id, title })),
    ...saved.filter(s => !chats.some(c => c.id === s.id))] : chats;
  return <div className="workspace">
    <aside><button onClick={newChat} disabled={busy}>New chat</button>
      <h2>Conversations</h2>
      {list.map(c => <button key={c.id} className={c.id === active ? 'selected' : 'secondary'}
        disabled={busy} onClick={() => open(c.id)}>{c.title}</button>)}
    </aside>
    <section className="chat"><header><h2>{persistent ? 'MongoDB history' : 'In-memory tutor'}</h2>
      {!persistent && <button className="secondary" onClick={clear} disabled={busy}>Clear chat</button>}</header>
      <div className="messages" aria-live="polite">
        {!current?.messages.length && <p>Ask a coding question to start.</p>}
        {current?.messages.map((m, i) => <article key={i} className={m.role}>
          <strong>{m.role === 'user' ? 'You' : 'Tutor'}</strong><p>{m.content}</p>
        </article>)}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <form onSubmit={send}><label htmlFor="prompt">Message</label>
        <textarea id="prompt" value={prompt} maxLength={15000} disabled={busy}
          onChange={e => setPrompt(e.target.value)} />
        <button disabled={busy || !prompt.trim()}>{busy ? 'Thinking…' : 'Send'}</button>
      </form>
    </section>
  </div>;
}
function App() {
  const [mode, setMode] = useState('memory');
  return <main><h1>Code Tutor</h1><p>Conversation memory lab</p>
    <nav><button className={mode === 'memory' ? 'selected' : 'secondary'} onClick={() => setMode('memory')}>Map memory</button>
      <button className={mode === 'database' ? 'selected' : 'secondary'} onClick={() => setMode('database')}>Persistent history</button></nav>
    <ChatWorkspace key={mode} persistent={mode === 'database'} />
  </main>;
}
createRoot(document.getElementById('root')).render(<App />);
