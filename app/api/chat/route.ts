import { NextResponse } from "next/server";

type ChatMessage = { role: "user" | "assistant"; content: string };

function getOllamaBaseUrl() {
  const configuredUrl = process.env.OLLAMA_BASE_URL;
  const baseUrl = configuredUrl || (process.env.NODE_ENV === "production" ? "" : "http://localhost:11434");
  if (!baseUrl) throw new Error("OLLAMA_NOT_CONFIGURED");

  let endpoint: URL;
  try {
    endpoint = new URL(baseUrl);
  } catch {
    throw new Error("OLLAMA_INVALID_URL");
  }

  if (!["http:", "https:"].includes(endpoint.protocol) || endpoint.username || endpoint.password) {
    throw new Error("OLLAMA_INVALID_URL");
  }
  if (process.env.NODE_ENV === "production" && endpoint.protocol !== "https:") {
    throw new Error("OLLAMA_HTTPS_REQUIRED");
  }
  return endpoint.toString().replace(/\/$/, "");
}

export async function POST(req: Request) {
  let body: { messages?: unknown; model?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 40) {
    return NextResponse.json({ error: "Send between 1 and 40 chat messages." }, { status: 400 });
  }

  const messages: ChatMessage[] = [];
  for (const item of body.messages) {
    if (!item || typeof item !== "object") {
      return NextResponse.json({ error: "Each message must include a valid role and text." }, { status: 400 });
    }
    const candidate = item as Record<string, unknown>;
    if ((candidate.role !== "user" && candidate.role !== "assistant") || typeof candidate.content !== "string" || !candidate.content.trim() || candidate.content.length > 12000) {
      return NextResponse.json({ error: "Messages must have a user or assistant role and contain 1–12,000 characters." }, { status: 400 });
    }
    messages.push({ role: candidate.role, content: candidate.content });
  }

  if (body.model !== undefined && (typeof body.model !== "string" || !body.model.trim() || body.model.length > 200)) {
    return NextResponse.json({ error: "The selected model name is invalid." }, { status: 400 });
  }

  let baseUrl: string;
  try {
    baseUrl = getOllamaBaseUrl();
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const message = code === "OLLAMA_NOT_CONFIGURED"
      ? "Ollama is not configured. Add OLLAMA_BASE_URL and OLLAMA_MODEL to your Cloudflare Worker variables, then redeploy."
      : code === "OLLAMA_HTTPS_REQUIRED"
        ? "The deployed app requires an HTTPS Ollama endpoint. Update OLLAMA_BASE_URL in Cloudflare."
        : "OLLAMA_BASE_URL must be a valid HTTP or HTTPS URL without embedded credentials.";
    return NextResponse.json({ error: message }, { status: 503 });
  }

  const model = typeof body.model === "string" ? body.model.trim() : process.env.OLLAMA_MODEL?.trim() || "schien/qwen3.5-lite";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.OLLAMA_API_KEY) headers.Authorization = `Bearer ${process.env.OLLAMA_API_KEY}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers,
      body: JSON.stringify({ model, messages, stream: false }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json({ error: response.status === 404
        ? `The model endpoint or model "${model}" was not found. Check OLLAMA_BASE_URL and confirm the model is installed.`
        : `The Ollama server returned HTTP ${response.status}. Check its availability, model name, and access settings.` }, { status: 502 });
    }

    const data = await response.json();
    const message = data?.message?.content;
    if (typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ error: "Ollama responded, but did not return a chat message. Check that the selected model supports chat." }, { status: 502 });
    }
    return NextResponse.json({ message });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    return NextResponse.json({ error: timedOut
      ? "The model took too long to respond. Check the Ollama server and try again."
      : "Could not reach the Ollama server. Check that OLLAMA_BASE_URL is publicly reachable over HTTPS." }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
