export function Troubleshooting({ items }: { items: Array<{ problem: string; fix: string }> }) {
  return (
    <dl className="space-y-4">
      {items.map((item) => (
        <div key={item.problem} className="surface p-4">
          <dt className="font-semibold">{item.problem}</dt>
          <dd className="mt-1 text-taupe-strong">{item.fix}</dd>
        </div>
      ))}
    </dl>
  );
}
