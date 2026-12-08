import Link from "next/link";

export function Wordmark() {
  return (
    <Link
      href="/"
      className="inline-flex min-h-11 items-center font-serif text-3xl font-semibold lowercase tracking-tight text-terracotta-strong hover:text-terracotta-deep"
      aria-label="sikho, home"
    >
      sikho
    </Link>
  );
}
