import type { GuideStep } from "@/content/guides/types";

export function Steps({ steps }: { steps: GuideStep[] }) {
  return (
    <ol className="space-y-6">
      {steps.map((step, i) => (
        <li key={step.title} className="surface p-5">
          <h3 className="text-lg font-semibold">
            <span className="text-terracotta-strong">Step {i + 1}.</span> {step.title}
          </h3>
          <div className="mt-2 space-y-3">
            {step.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          {step.note ? <p className="mt-3 text-sm text-taupe-strong">Note: {step.note}</p> : null}
        </li>
      ))}
    </ol>
  );
}
