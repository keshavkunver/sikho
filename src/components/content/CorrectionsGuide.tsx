"use client";

import { useSearchParams } from "next/navigation";
import { CorrectionsBody } from "./CorrectionsBody";

interface Props {
  email: string | null;
  githubUrl: string | null;
}

/** Language-aware part of the corrections page. Reads ?language= on the client so the page stays static. */
export function CorrectionsGuide({ email, githubUrl }: Props) {
  const params = useSearchParams();
  const language = (params.get("language") ?? "").slice(0, 60);
  const word = (params.get("word") ?? "").slice(0, 80);
  return <CorrectionsBody email={email} githubUrl={githubUrl} language={language} word={word} />;
}
