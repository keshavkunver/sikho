import { CopyTemplate } from "./CopyTemplate";

interface Props {
  email: string | null;
  githubUrl: string | null;
  language: string;
  word: string;
}

/** How-to-send and template sections. Renders without JS; the language is filled in when known. */
export function CorrectionsBody({ email, githubUrl, language, word }: Props) {
  const subjectParts = ["Sikho correction"];
  if (language) subjectParts.push(language);
  if (word) subjectParts.push(word);
  const subject = subjectParts.join(": ");

  const template = [
    `Language: ${language}`,
    `Rank or word: ${word}`,
    "What is wrong:",
    "Suggested fix:",
    "How I know (for example, a dictionary, or I speak the language):",
  ].join("\n");

  const mailto = email ? `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(template)}` : null;
  const issues = githubUrl ? `${githubUrl.replace(/\/$/, "")}/issues/new?title=${encodeURIComponent(subject)}&body=${encodeURIComponent(template)}` : null;

  return (
    <div className="space-y-8">
      {language ? (
        <p className="surface p-4" role="status">
          You are reporting a correction for <strong>{language}</strong>
          {word ? (
            <>
              , word <strong>{word}</strong>
            </>
          ) : null}
          .
        </p>
      ) : null}

      <section aria-labelledby="send-heading">
        <h2 id="send-heading" className="text-2xl font-semibold">
          How to send it
        </h2>
        {mailto || issues ? (
          <div className="mt-3 flex flex-wrap gap-3">
            {mailto ? (
              <a className="btn btn-primary" href={mailto}>
                Send by email
              </a>
            ) : null}
            {issues ? (
              <a className="btn" href={issues} rel="noopener noreferrer" target="_blank">
                Open a GitHub issue
              </a>
            ) : null}
          </div>
        ) : (
          <p className="mt-3">
            The correction channel is not configured yet in this build, so there is nowhere to send a report from this page. You can still
            prepare your note with the template below and keep it until a channel is added.
          </p>
        )}
      </section>

      <section aria-labelledby="template-heading">
        <h2 id="template-heading" className="text-2xl font-semibold">
          Copy this template
        </h2>
        <p className="mt-2">Fill it in, then paste it into your message.</p>
        <div className="mt-3">
          <CopyTemplate id="correction-template" text={template} />
        </div>
      </section>
    </div>
  );
}
