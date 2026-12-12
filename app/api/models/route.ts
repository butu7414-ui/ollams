import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const configuredUrl = process.env.OLLAMA_BASE_URL;
  const baseUrl = configuredUrl || (process.env.NODE_ENV === "production" ? "" : "http://localhost:11434");
  if (!baseUrl) {
    return NextResponse.json({ error: "Ollama is not configured. Add OLLAMA_BASE_URL in your Cloudflare Worker settings." }, { status: 503 });
  }

  let endpoint: URL;
  try {
    endpoint = new URL(baseUrl);
  } catch {
    return NextResponse.json({ error: "OLLAMA_BASE_URL must be a valid HTTP or HTTPS URL." }, { status: 503 });
  }
  if (!["http:", "https:"].includes(endpoint.protocol) || endpoint.username || endpoint.password || (process.env.NODE_ENV === "production" && endpoint.protocol !== "https:")) {
    return NextResponse.json({ error: "The deployed app requires an HTTPS Ollama URL without embedded credentials." }, { status: 503 });
  }

  const headers: Record<string, string> = {};
  if (process.env.OLLAMA_API_KEY) headers.Authorization = `Bearer ${process.env.OLLAMA_API_KEY}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const baseUrl = endpoint.toString().endsWith("/") ? endpoint.toString().slice(0, -1) : endpoint.toString();
    const response = await fetch(`${baseUrl}/api/tags`, { headers, signal: controller.signal, cache: "no-store" });
    if (!response.ok) return NextResponse.json({ error: `Ollama returned HTTP ${response.status} while listing models.` }, { status: 502 });
    const data = await response.json();
    const models = Array.isArray(data?.models) ? data.models.map((item: { name?: unknown }) => item?.name).filter((name: unknown): name is string => typeof name === "string") : [];
    return NextResponse.json({ models, defaultModel: process.env.OLLAMA_MODEL?.trim() || "schien/qwen3.5-lite" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    return NextResponse.json({ error: timedOut ? "Timed out while checking the Ollama server." : "Could not reach the Ollama server. Check its HTTPS URL and access settings." }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
