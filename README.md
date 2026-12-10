# Ollama Chat
A clean chat app for your Ollama models, built with Next.js and ready for Vercel.

## Run locally
1. Install [Ollama](https://ollama.com/download) and start it.
2. In a terminal run `ollama pull llama3.2`.
3. Copy `.env.example` to `.env.local`.
4. Run `npm install` then `npm run dev` and visit http://localhost:3000.

## Deploy on Vercel
Import this repository into Vercel. Set `OLLAMA_BASE_URL` to a reachable Ollama server URL and `OLLAMA_MODEL` to a model you have pulled, then deploy.

A local `localhost` Ollama server is not reachable by Vercel after deployment. The model endpoint must be hosted somewhere Vercel can access. Protect a public endpoint with authentication and configure appropriate network access before using it.
