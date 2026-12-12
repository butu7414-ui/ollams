"use client";

import { useEffect, useState } from "react";
import { Bot, Plus, Send, Settings2, Sparkles, User, LoaderCircle, X } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showSetup, setShowSetup] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [modelsLoading, setModelsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/models", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load models.");
        if (!active) return;
        const available: string[] = Array.isArray(data.models) ? data.models : [];
        setModels(available);
        setSelectedModel(data.defaultModel && available.includes(data.defaultModel) ? data.defaultModel : available[0] || "");
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Could not connect to Ollama.");
      })
      .finally(() => {
        if (active) setModelsLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function send(text = input) {
    if (!text.trim() || busy) return;
    if (!selectedModel) {
      setError("No Ollama model is available. Open Setup and check your server connection.");
      return;
    }
    const next = [...messages, { role: "user" as const, content: text.trim() }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, model: selectedModel }),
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
        <div className="brand"><span className="brand-icon"><Bot size={20} /></span><span>ollams</span></div>
        <button className="new-chat" onClick={() => { setMessages([]); setError(""); }}><Plus size={17} /> New chat</button>
        <div className="side-label">YOUR SPACE</div>
        <div className="side-note">Your messages go through this app's protected server connection to your Ollama model.</div>
        <div className="side-bottom"><span>{models.length ? `${models.length} model(s) available` : "Server connection · see Setup"}</span><button aria-label="Setup information" title="Show deployment setup" onClick={() => setShowSetup(true)}><Settings2 size={16} /></button></div>
      </aside>

      <section className="workspace">
        <header>
          <div className="mobile-brand"><Bot size={18} /> Ollams</div>
          <label className="model-picker-label" htmlFor="model-picker">MODEL</label>
          <select id="model-picker" className="model-picker" value={selectedModel} onChange={(event) => setSelectedModel(event.target.value)} disabled={modelsLoading || models.length === 0 || busy}>
            {modelsLoading && <option value="">Loading models…</option>}
            {!modelsLoading && models.length === 0 && <option value="">No models found</option>}
            {models.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
          <button className="settings" onClick={() => setShowSetup((open) => !open)} aria-expanded={showSetup}><Settings2 size={18} /><span>Setup</span></button>
        </header>

        {showSetup && <section className="setup-panel" aria-label="Ollama setup instructions">
          <button className="setup-close" onClick={() => setShowSetup(false)} aria-label="Close setup"><X size={16} /></button>
          <strong>Connect your Ollama server</strong>
          <p>In Cloudflare Workers, open your Worker → Settings → Variables and Secrets, then add:</p>
          <code>OLLAMA_BASE_URL</code><span>Public HTTPS URL for your Ollama gateway (without /api).</span>
          <code>OLLAMA_MODEL</code><span>Default installed model, for example schien/qwen3.5-lite.</span>
          <code>OLLAMA_API_KEY</code><span>Optional bearer token. Store it as a Secret.</span>
          <p className="setup-foot">Ollama must run on a separate server. Your computer's localhost address cannot be reached by a cloud deployment. Keep the Ollama endpoint protected.</p>
        </section>}

        <div className="chat-area">
          {messages.length === 0 ? <div className="welcome">
            <div className="spark"><Sparkles size={20} /></div>
            <div className="eyebrow">YOUR AI, YOUR MODEL</div>
            <h1>A little more<br /><em>you.</em></h1>
            <p>Choose an installed model and start a conversation. Your model runs on your Ollama server.</p>
            {error && <div className="error">{error}<br /><small>Open Setup to check your Cloudflare and Ollama connection settings.</small></div>}
            <div className="suggestions">{["Explain a tricky idea simply", "Help me write something", "Give me ideas for a project"].map((item, index) =>
              <button key={item} onClick={() => send(item)}><span>{["01", "02", "03"][index]}</span>{item}<b>↗</b></button>
            )}</div>
          </div> : <div className="messages">
            {messages.map((message, index) => <div className={`message ${message.role}`} key={index}>
              <div className="avatar">{message.role === "assistant" ? <Bot size={17} /> : <User size={16} />}</div>
              <div className="bubble"><div className="role-name">{message.role === "assistant" ? selectedModel.toUpperCase() : "YOU"}</div><p>{message.content}</p></div>
            </div>)}
            {busy && <div className="message assistant"><div className="avatar"><Bot size={17} /></div><div className="bubble"><LoaderCircle className="spin" size={18} /></div></div>}
            {error && <div className="error">{error}<br /><small>Open Setup to check your Cloudflare and Ollama connection settings.</small></div>}
          </div>}
        </div>

        <div className="composer-wrap">
          <div className="composer">
            <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); send(); } }} placeholder="Ask whatever's on your mind..." rows={1} />
            <button className="send" onClick={() => send()} disabled={!input.trim() || busy || !selectedModel} aria-label="Send"><Send size={17} /></button>
          </div>
          <div className="hint">Powered by Ollama <span>·</span> Select from your installed models</div>
        </div>
      </section>
    </main>
  );
}
