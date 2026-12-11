import type { Metadata } from "next";
import "./style.css";

export const metadata: Metadata = {
  title: "Ollama Chat",
  description: "A chat interface powered by your configured Ollama server.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
