import { SiteNav } from "./site-nav";
import { Wordmark } from "./wordmark";

export function SiteHeader() {
  return (
    <header className="border-b border-sand bg-ivory">
      <div className="page-container flex flex-wrap items-center justify-between gap-x-6 gap-y-0 py-2">
        <Wordmark />
        <SiteNav />
      </div>
    </header>
  );
}
