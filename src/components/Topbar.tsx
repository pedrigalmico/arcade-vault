"use client";

import { useState } from "react";
import type { User } from "firebase/auth";
import ThemeToggle from "./ThemeToggle";

interface TopbarProps {
  search: string;
  onSearchChange: (v: string) => void;
  onUploadClick: () => void;
  user: User;
  onSignOut: () => Promise<void>;
}

export default function Topbar({
  search,
  onSearchChange,
  onUploadClick,
  user,
  onSignOut,
}: TopbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 grid h-[60px] grid-cols-[220px_1fr_240px] items-center border-b border-line bg-topbar-bg px-7 backdrop-blur-[8px]">
      <div className="flex items-center gap-2.5">
        <div className="relative h-[18px] w-[18px] border border-accent after:absolute after:inset-1 after:bg-accent after:content-['']" />
        <span className="font-sans text-[11px] font-bold tracking-[0.22em]">
          ARCADE VAULT
        </span>
        <span className="ml-2 font-mono text-[10px] tracking-[0.08em] text-ink-faint">
          REV.07 · 2026
        </span>
      </div>

      <div className="relative justify-self-center w-full max-w-[520px]">
        <svg
          className="absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-mid"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        >
          <circle cx="7" cy="7" r="5" />
          <path d="M11 11l3.2 3.2" />
        </svg>
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search assets, tags, formats…"
          className="w-full border-b border-line-strong bg-transparent py-2.5 pl-[22px] pr-8 font-sans text-sm font-light text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent"
        />
        <span className="absolute right-0 top-1/2 -translate-y-1/2 font-mono text-[10px] tracking-[0.06em] text-ink-faint">
          ⌘K
        </span>
      </div>

      <div className="flex items-center justify-end gap-3.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-mid">
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-accent align-[1px]" />
          SYNCED
        </span>
        <ThemeToggle />
        <button
          onClick={onUploadClick}
          className="inline-flex cursor-pointer items-center gap-2 border-0 bg-accent px-4 py-2.5 font-sans text-[11px] font-bold tracking-[0.16em] text-upload-text transition-colors hover:bg-upload-hover"
        >
          <span className="font-bold">+</span>UPLOAD
        </button>
        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-8 w-8 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-line-strong bg-panel"
            title={user.displayName || user.email || "Account"}
          >
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt=""
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="font-mono text-[10px] font-bold text-ink-mid">
                {(user.displayName || user.email || "?")[0].toUpperCase()}
              </span>
            )}
          </button>
          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-[60]"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-full z-[61] mt-1.5 w-[200px] border border-line bg-panel shadow-lg">
                <div className="border-b border-line px-4 py-3">
                  <div className="truncate text-[12px] font-medium text-ink">
                    {user.displayName}
                  </div>
                  <div className="truncate font-mono text-[10px] text-ink-faint">
                    {user.email}
                  </div>
                </div>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut();
                  }}
                  className="w-full cursor-pointer border-none bg-transparent px-4 py-2.5 text-left font-mono text-[10px] uppercase tracking-[0.12em] text-ink-mid transition-colors hover:bg-panel-hover hover:text-ink"
                >
                  SIGN OUT
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
