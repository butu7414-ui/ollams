# Ollama Chat

A clean Ollama chat interface built with Next.js 15 and React 19.

## Run locally

1. Install [Ollama](https://ollama.com/download) and start it.
2. Pull a model, for example: `ollama pull qwen3.5:4b`.
3. Copy `.env.example` to `.env.local`.
4. Run `npm install`, then `npm run dev`.
5. Visit http://localhost:3000.

For local development, the chat route falls back to `http://localhost:11434` when `OLLAMA_BASE_URL` is not set.

## Deploy on Netlify

1. Import this repository into Netlify and use the `main` branch.
2. Netlify detects Next.js and uses its Next.js runtime. The build command is `npm run build`.
3. In **Project configuration → Environment variables**, add:

   - `OLLAMA_BASE_URL`: the public HTTPS base URL of your Ollama server, without the trailing `/api` path.
   - `OLLAMA_MODEL`: the exact model name installed on that server (for example `qwen3.5:4b`).
   - `OLLAMA_API_KEY`: optional bearer token, only if your Ollama gateway requires one.

4. Trigger a new deploy after changing environment variables.

**Important:** Ollama running on your laptop at `localhost:11434` is not reachable from a cloud-hosted Netlify function. You must run Ollama on a server or securely expose it through an HTTPS endpoint that Netlify can reach. Protect that endpoint; do not expose an unauthenticated Ollama API to the public internet.

The chat route sends prompts from the browser to this app's server endpoint, which then forwards them to the configured Ollama server. Do not enter private or sensitive information unless you trust the server you configured.
