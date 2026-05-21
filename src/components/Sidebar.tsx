"use client";

import type { Asset } from "@/lib/types";

interface SidebarProps {
  assets: Asset[];
  activeTags: Set<string>;
  onToggleTag: (tag: string) => void;
  onClearTags: () => void;
}

export default function Sidebar({
  assets,
  activeTags,
  onToggleTag,
  onClearTags,
}: SidebarProps) {
  const allTags = Array.from(new Set(assets.flatMap((a) => a.tags))).sort();

  const tagCounts = new Map<string, number>();
  for (const a of assets) {
    for (const t of a.tags) {
      tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    }
  }

  return (
    <aside className="sticky top-[60px] flex h-[calc(100vh-60px)] w-[220px] shrink-0 flex-col gap-7 self-start border-r border-line px-6 pt-8 pb-6">
      <div>
        <div className="mb-3.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-ink-faint">
          <span>FILTERS · TAGS</span>
          <span className="text-ink-mid">
            {String(allTags.length).padStart(2, "0")}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          {allTags.map((tag) => {
            const active = activeTags.has(tag);
            return (
              <button
                key={tag}
                onClick={() => onToggleTag(tag)}
                className={`flex cursor-pointer items-center gap-2.5 border-none bg-transparent py-1.5 text-[13px] font-light transition-colors ${active ? "text-ink" : "text-ink-mid hover:text-ink"}`}
              >
                <span
                  className={`h-[5px] w-[5px] rounded-full transition-colors ${active ? "bg-accent shadow-[0_0_0_3px_var(--accent-soft)]" : "bg-transparent"}`}
                />
                <span>{tag}</span>
                <span className="ml-auto font-mono text-[10px] text-ink-faint">
                  {String(tagCounts.get(tag) || 0).padStart(2, "0")}
                </span>
              </button>
            );
          })}
        </div>
        {allTags.length > 0 && (
          <div className="mt-3 flex items-center gap-2.5 border-t border-line pt-3.5">
            <button
              onClick={onClearTags}
              className="cursor-pointer border-none bg-transparent font-mono text-[10px] uppercase tracking-[0.14em] text-ink-mid hover:text-accent-ink"
            >
              CLEAR
            </button>
          </div>
        )}
      </div>

      <div className="flex-1" />

      <div className="border-t border-line pt-[18px]">
        <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-faint">
          VAULT STATS
        </div>
        <div className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between font-mono text-[10px] tracking-[0.08em]">
            <span className="uppercase text-ink-faint">Total</span>
            <span className="text-ink">
              {String(assets.length).padStart(2, "0")}
            </span>
          </div>
          <div className="flex items-baseline justify-between font-mono text-[10px] tracking-[0.08em]">
            <span className="uppercase text-ink-faint">Categories</span>
            <span className="text-ink">04</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
