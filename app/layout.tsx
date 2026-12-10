import type { Metadata } from "next";
import "./style.css";
export const metadata: Metadata = { title: "Ollama Chat", description: "A private AI chat powered by Ollama." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
