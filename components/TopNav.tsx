"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { MODULES } from "@/lib/modules";

export function TopNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="border-b border-border bg-white">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="font-heading text-xl font-bold text-ink-dark" onClick={() => setOpen(false)}>
          InterviewKickstart
        </Link>
        <button
          type="button"
          className="rounded border border-border px-3 py-1.5 text-sm font-medium xl:hidden"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <nav
        id="main-nav"
        aria-label="Modules"
        className={`${open ? "block" : "hidden"} border-t border-border xl:block`}
      >
        <ul className="mx-auto flex max-w-[1200px] flex-col px-4 sm:px-6 xl:flex-row xl:gap-1 xl:overflow-x-auto">
          {MODULES.map((m) => {
            const href = `/${m.slug}`;
            const active = pathname === href;
            return (
              <li key={m.slug}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-2 py-3 text-sm font-medium xl:px-3 ${
                    active ? "border-accent text-accent-dark" : "border-transparent text-muted hover:text-ink-dark"
                  }`}
                >
                  <span className="text-muted-2">{m.number}</span>
                  {m.title}
                </Link>
              </li>
            );
          })}
          <li className="xl:ml-auto">
            <Link
              href="/about"
              onClick={() => setOpen(false)}
              aria-current={pathname === "/about" ? "page" : undefined}
              className={`flex whitespace-nowrap border-b-2 px-2 py-3 text-sm font-medium xl:px-3 ${
                pathname === "/about" ? "border-accent text-accent-dark" : "border-transparent text-muted hover:text-ink-dark"
              }`}
            >
              About
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
