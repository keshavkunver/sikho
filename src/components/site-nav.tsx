"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/languages", label: "Languages" },
  { href: "/guides", label: "Guides" },
  { href: "/mission", label: "Our Mission" },
] as const;

/**
 * Primary navigation. Three short links wrap under the wordmark on narrow
 * screens instead of hiding behind a menu button, so it needs no JS to open
 * and every link stays one tap away. The client boundary only supplies
 * aria-current.
 */
export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary">
      <ul className="flex flex-wrap items-center gap-x-1 sm:gap-x-3">
        {NAV.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center px-2 text-[0.9375rem] font-semibold underline-offset-8 hover:text-terracotta-strong hover:underline sm:px-3 ${
                  active ? "text-terracotta-strong underline decoration-2" : "text-ink"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
