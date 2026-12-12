# Ollams

A lightweight Ollama chat interface built with Next.js 15 and React 19, deployed on **Cloudflare Workers**.

## What this app uses from Ollama

Ollams talks to the official Ollama HTTP API rather than embedding the Ollama engine in the website:

- `POST /api/chat` — send conversation messages to the selected model.
- `GET /api/tags` — discover models installed on your Ollama server (exposed to the UI through `/api/models`).
- Model selection — choose from the models actually installed on your server.
- Server-side proxy — the browser calls Ollams; only the Worker calls your Ollama endpoint, so the Ollama URL and API token are not exposed to browser JavaScript.

The default model is `schien/qwen3.5-lite`. Set `OLLAMA_MODEL` to another installed model if you prefer.

## Run locally

1. Install [Ollama](https://ollama.com/download) and start it.
2. Pull your preferred model:
   ```bash
   ollama pull schien/qwen3.5-lite
   ```
3. Create `.env.local` with:
   ```dotenv
   OLLAMA_BASE_URL=http://localhost:11434
   OLLAMA_MODEL=schien/qwen3.5-lite
   # Optional: only if your Ollama gateway requires bearer authentication
   OLLAMA_API_KEY=
   ```
4. Install dependencies and start Next.js:
   ```bash
   npm install
   npm run dev
   ```
5. Open http://localhost:3000.

## Free hosting: Cloudflare Workers

This repository is configured for the OpenNext Cloudflare adapter.

1. Create a free [Cloudflare account](https://dash.cloudflare.com/sign-up).
2. Connect GitHub repository `butu7414-ui/ollams` in **Workers & Pages → Create application → Workers → Import a repository**.
3. Use the repository's `main` branch. Configure the Workers Build commands as **Build command** `npx opennextjs-cloudflare build` and **Deploy command** `npx wrangler deploy`. The adapter build runs the Next.js build and prepares the Worker bundle before Wrangler deploys it.
4. Set these Worker variables/secrets in the Cloudflare dashboard:
   - `OLLAMA_BASE_URL` — public HTTPS base URL of your Ollama gateway, without the trailing `/api`.
   - `OLLAMA_MODEL` — exact installed model name; defaults to `schien/qwen3.5-lite`.
   - `OLLAMA_API_KEY` — optional bearer token; store this as a **Secret**, not a plain variable.
5. Deploy. Cloudflare gives the app a `*.workers.dev` address. You can add a custom domain later if you own one.

For a local terminal deployment, run `npm install`, then `npm run deploy` and follow Wrangler's Cloudflare login prompt.

## Important: hosting the model

Cloudflare hosts the **website and secure API proxy**. It does not run Ollama model weights. Ollama must run on a separate computer or inference server that the Worker can reach over HTTPS.

A laptop's `localhost:11434` is not reachable from a cloud Worker. Do not expose an unauthenticated Ollama API directly to the public internet. Put an authenticated HTTPS gateway or a properly secured tunnel in front of it, then store its URL and token in Cloudflare.

## Cloudflare free-tier notes

Cloudflare Workers Free currently includes up to 100,000 requests per day, subject to CPU and other platform limits. The AI inference happens on your Ollama host, not on the Worker. Check Cloudflare's current [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) before production use.

## Project layout

- `app/page.tsx` — chat interface and model picker.
- `app/api/chat/route.ts` — validated server-side chat proxy.
- `app/api/models/route.ts` — lists installed Ollama models.
- `wrangler.jsonc` and `open-next.config.ts` — Cloudflare deployment configuration.

## Security

- Never commit `.env.local`, `.dev.vars`, API keys, or private endpoints.
- Keep Ollama behind an authenticated HTTPS gateway.
- Do not add public endpoints for Ollama's destructive/admin APIs such as model deletion, pushing, or creating models.
