import { useEffect, useRef, useState } from 'react';
import { Bot, Send, User } from 'lucide-react';
import api, { errorMessage } from '../../api/client.js';
import { PageHeader } from '../../components/ui.jsx';

const SUGGESTIONS = ['What should I do if my wallet is stolen?', 'How do I cancel an SOS I sent by mistake?', 'Tips for travelling alone at night', 'Someone is injured. What do I do first?'];

export default function Assistant() {
  const [messages, setMessages] = useState([{ role: 'assistant', text: 'Hi, I am the SafeYatra assistant. Ask me about travel safety, what to do in an emergency, or how to use this app. In a life-threatening situation, call 112 first.' }]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const end = useRef(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy]);

  const send = async (text) => {
    const message = text.trim();
    if (!message || busy) return;
    const history = messages.slice(1).map(({ role, text: t }) => ({ role, text: t }));
    setMessages((m) => [...m, { role: 'user', text: message }]);
    setInput('');
    setBusy(true);
    try {
      const { data } = await api.post('/chat', { message, history });
      setOffline(data.source === 'offline');
      setMessages((m) => [...m, { role: 'assistant', text: data.reply }]);
    } catch (err) {
      setMessages((m) => [...m, { role: 'assistant', text: errorMessage(err, 'I could not answer that. Please try again.'), error: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Safety assistant" text="Quick, practical answers. It cannot replace emergency services." />
      <div className="card flex h-[68vh] min-h-[420px] flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${m.role === 'user' ? 'bg-navy-700 text-white' : 'bg-leaf-50 text-leaf-700'}`}>
                {m.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </span>
              <p className={`max-w-[80%] whitespace-pre-line rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'bg-navy-700 text-white' : m.error ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-800'}`}>{m.text}</p>
            </div>
          ))}
          {busy && <p className="pl-10 text-sm text-slate-400">Thinking...</p>}
          {messages.length === 1 && (
            <div className="flex flex-wrap gap-2 pl-10">
              {SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-slate-300 px-3 py-1.5 text-left text-sm text-slate-600 hover:bg-slate-50">{s}</button>)}
            </div>
          )}
          <div ref={end} />
        </div>
        {offline && <p className="border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-700">Showing built-in answers. The AI service is not set up or is unavailable right now.</p>}
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 border-t border-slate-200 p-3">
          <input className="input" placeholder="Ask a safety question" maxLength={1000} value={input} onChange={(e) => setInput(e.target.value)} />
          <button className="btn-primary" disabled={busy || !input.trim()} aria-label="Send"><Send className="h-4 w-4" /></button>
        </form>
      </div>
    </>
  );
}
