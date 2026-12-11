"use client";

import { useState } from "react";
import { Bot, Plus, Send, Settings2, Sparkles, User, LoaderCircle, X } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showSetup, setShowSetup] = useState(false);

  async function send(text = input) {
    if (!text.trim() || busy) return;
    const next = [...messages, { role: "user" as const, content: text.trim() }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not reach the model.");
      setMessages([...next, { role: "assistant", content: data.message }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-icon"><Bot size={20} /></span><span>ollama<span className="brand-light">.chat</span></span></div>
        <button className="new-chat" onClick={() => { setMessages([]); setError(""); }}><Plus size={17} /> New chat</button>
        <div className="side-label">YOUR SPACE</div>
        <div className="side-note">Prompts are sent securely to the Ollama server configured for this deployment.</div>
        <div className="side-bottom"><span>Server connection · see Setup</span><button aria-label="Setup information" title="Show deployment setup" onClick={() => setShowSetup(true)}><Settings2 size={16} /></button></div>
      </aside>

      <section className="workspace">
        <header>
          <div className="mobile-brand"><Bot size={18} /> Ollama Chat</div>
          <div className="model-pill">Ollama server</div>
          <button className="settings" onClick={() => setShowSetup((open) => !open)} aria-expanded={showSetup}><Settings2 size={18} /><span>Setup</span></button>
        </header>

        {showSetup && <section className="setup-panel" aria-label="Ollama setup instructions">
          <button className="setup-close" onClick={() => setShowSetup(false)} aria-label="Close setup"><X size={16} /></button>
          <strong>Connect your Ollama server</strong>
          <p>In Netlify, open Project configuration → Environment variables and add:</p>
          <code>OLLAMA_BASE_URL</code><span>Public HTTPS URL for your Ollama server (without /api).</span>
          <code>OLLAMA_MODEL</code><span>Exact model name available on that server, for example llama3.2.</span>
          <code>OLLAMA_API_KEY</code><span>Optional bearer token if your server is protected.</span>
          <p className="setup-foot">A local localhost address on your computer cannot be reached by a cloud deployment. Redeploy after changing environment variables.</p>
        </section>}

        <div className="chat-area">
          {messages.length === 0 ? <div className="welcome">
            <div className="spark"><Sparkles size={20} /></div>
            <div className="eyebrow">YOUR AI, YOUR MODEL</div>
            <h1>A little more<br /><em>you.</em></h1>
            <p>Ask anything. Your messages are sent to the Ollama server connected to this app.</p>
            <div className="suggestions">{["Explain a tricky idea simply", "Help me write something", "Give me ideas for a project"].map((item, index) =>
              <button key={item} onClick={() => send(item)}><span>{["01", "02", "03"][index]}</span>{item}<b>↗</b></button>
            )}</div>
          </div> : <div className="messages">
            {messages.map((message, index) => <div className={`message ${message.role}`} key={index}>
              <div className="avatar">{message.role === "assistant" ? <Bot size={17} /> : <User size={16} />}</div>
              <div className="bubble"><div className="role-name">{message.role === "assistant" ? "OLLAMA" : "YOU"}</div><p>{message.content}</p></div>
            </div>)}
            {busy && <div className="message assistant"><div className="avatar"><Bot size={17} /></div><div className="bubble"><LoaderCircle className="spin" size={18} /></div></div>}
            {error && <div className="error">{error}<br /><small>Open Setup for the required Netlify environment variables.</small></div>}
          </div>}
        </div>

        <div className="composer-wrap">
          <div className="composer">
            <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); send(); } }} placeholder="Ask whatever's on your mind..." rows={1} />
            <button className="send" onClick={() => send()} disabled={!input.trim() || busy} aria-label="Send"><Send size={17} /></button>
          </div>
          <div className="hint">Powered by Ollama <span>·</span> Your model runs on your configured server</div>
        </div>
      </section>
    </main>
  );
}
