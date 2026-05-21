"use client";

import { CATEGORIES, type Asset } from "@/lib/types";

interface CategoryCardsProps {
  activeCategory: Asset["category"] | null;
  onSelect: (cat: Asset["category"]) => void;
  assets: Asset[];
}

export default function CategoryCards({
  activeCategory,
  onSelect,
  assets,
}: CategoryCardsProps) {
  return (
    <div className="mb-8 grid grid-cols-4 gap-3.5">
      {CATEGORIES.map((c) => {
        const count = assets.filter((a) => a.category === c.id).length;
        const active = activeCategory === c.id;
        return (
          <button
            key={c.id}
            onClick={() => onSelect(c.id)}
            className={`relative block cursor-pointer border-l-2 bg-panel px-5 py-[18px] text-left transition-colors hover:bg-panel-hover ${active ? "border-l-accent bg-panel-active" : "border-l-transparent"}`}
          >
            <div
              className={`font-mono text-[10px] tracking-[0.16em] ${active ? "text-accent-ink" : "text-ink-faint"}`}
            >
              {c.num} · CATEGORY
            </div>
            <div className="-tracking-[0.005em] mt-3.5 text-[17px] font-bold">
              {c.name}
            </div>
            <div className="mt-1 font-mono text-[11px] tracking-[0.04em] text-ink-mid">
              {c.fmt}
            </div>
            <div className="mt-[22px] flex items-baseline justify-between">
              <div className="-tracking-[0.02em] text-[28px] font-bold leading-none">
                {String(count).padStart(2, "0")}
                <small className="ml-1.5 font-mono text-[10px] font-normal tracking-[0.08em] text-ink-faint">
                  ASSETS
                </small>
              </div>
              <span className="text-sm text-ink-faint transition-all group-hover:translate-x-[3px] group-hover:text-accent-ink">
                →
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
