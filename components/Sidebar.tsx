"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { getModule, journeyModules } from "@/lib/modules";

type Item = { href: string; label: string; badge?: ReactNode; hint?: string };

function NavLink({ item, active, onNavigate }: { item: Item; active: boolean; onNavigate: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`group flex items-center gap-3 rounded-md border-l-[3px] px-3 py-2.5 text-sm transition ${
        active
          ? "border-brand-deep bg-sky-2 font-semibold text-brand-deep"
          : "border-transparent font-medium text-ink hover:bg-sky hover:text-brand-deep"
      }`}
    >
      {item.badge}
      <span className="min-w-0 flex-1">
        <span className="block truncate">{item.label}</span>
        {item.hint ? <span className={`block text-xs font-normal ${active ? "text-brand-deep/80" : "text-muted-2"}`}>{item.hint}</span> : null}
      </span>
    </Link>
  );
}

function StepBadge({ n, active }: { n: number; active: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
        active ? "btn-primary text-white" : "bg-sky-2 text-brand-deep group-hover:bg-white"
      }`}
    >
      {n}
    </span>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-muted-2" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function SidebarContent({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname === `${href}/`);
  const features = journeyModules();
  const evals = getModule("evals");

  return (
    <nav aria-label="Main" className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-5">
        <Link href="/" onClick={onNavigate} className="font-heading text-xl font-bold text-ink-dark">
          InterviewKickstart
        </Link>
        <p className="mt-0.5 text-xs text-muted-2">AI features concept</p>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        <NavLink item={{ href: "/", label: "Home", badge: <Icon d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /> }} active={isActive("/")} onNavigate={onNavigate} />

        <div>
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-2">AI features</p>
          <ul className="space-y-1" data-testid="sidebar-features">
            {features.map((m, i) => {
              const href = `/${m.slug}`;
              const active = isActive(href);
              return (
                <li key={m.slug}>
                  <NavLink item={{ href, label: m.title, hint: m.journeyStep ?? undefined, badge: <StepBadge n={i + 1} active={active} /> }} active={active} onNavigate={onNavigate} />
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-2">Insights</p>
          <ul className="space-y-1">
            {evals ? (
              <li>
                <NavLink
                  item={{ href: "/evals", label: evals.title, badge: <Icon d="M4 20V10M10 20V4M16 20v-7M22 20H2" /> }}
                  active={isActive("/evals")}
                  onNavigate={onNavigate}
                />
              </li>
            ) : null}
            <li>
              <NavLink
                item={{ href: "/about", label: "About this project", badge: <Icon d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01" /> }}
                active={isActive("/about")}
                onNavigate={onNavigate}
              />
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border px-5 py-4 text-xs text-muted-2">Portfolio concept · sample data only</div>
    </nav>
  );
}

/** Left sidebar on desktop; slide-out drawer on smaller screens. */
export function Sidebar() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-white px-4 py-3 lg:hidden">
        <Link href="/" className="font-heading text-lg font-bold text-ink-dark">
          InterviewKickstart
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="mobile-sidebar"
          className="flex items-center gap-2 rounded border border-border px-3 py-1.5 text-sm font-medium text-ink"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          Menu
        </button>
      </div>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 border-r border-border bg-white lg:block">
        <SidebarContent onNavigate={() => undefined} />
      </aside>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink-dark/40" onClick={() => setOpen(false)} />
          <aside id="mobile-sidebar" className="absolute inset-y-0 left-0 w-[85%] max-w-[300px] bg-white shadow-xl">
            <SidebarContent onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      ) : null}
    </>
  );
}
