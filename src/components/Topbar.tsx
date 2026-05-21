"use client";

import ThemeToggle from "./ThemeToggle";

interface TopbarProps {
  search: string;
  onSearchChange: (v: string) => void;
  onUploadClick: () => void;
}

export default function Topbar({
  search,
  onSearchChange,
  onUploadClick,
}: TopbarProps) {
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
      </div>
    </header>
  );
}
