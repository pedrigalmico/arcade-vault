"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { deleteDocRest } from "@/lib/firestore-rest";
import { useAssets } from "@/lib/hooks";
import { useAuth } from "@/lib/auth-context";
import { getAssetUrl } from "@/lib/utils";
import { thumbnailUrl } from "@/lib/cloudinary";
import type { Asset } from "@/lib/types";

import Topbar from "@/components/Topbar";
import Sidebar from "@/components/Sidebar";
import CategoryCards from "@/components/CategoryCards";
import AssetCard from "@/components/AssetCard";
import UploadModal from "@/components/UploadModal";
import DeleteDialog from "@/components/DeleteDialog";

type SortMode = "recent" | "name" | "size";
type ViewMode = "grid" | "clean";

export default function Home() {
  const { user, loading: authLoading, signOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [user, authLoading, router]);
  const [activeCategory, setActiveCategory] =
    useState<Asset["category"]>("images");
  const [activeTags, setActiveTags] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortMode>("recent");
  const [view, setView] = useState<ViewMode>("grid");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Asset | null>(null);

  const { assets, loading, refresh } = useAssets();

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
          LOADING VAULT…
        </span>
      </div>
    );
  }

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.querySelector<HTMLInputElement>('input[type="text"]')?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const filtered = useMemo(() => {
    let list = assets.filter((a) => a.category === activeCategory);

    if (activeTags.size > 0) {
      list = list.filter((a) =>
        [...activeTags].every((t) => a.tags.includes(t))
      );
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (a) =>
          a.filename.toLowerCase().includes(q) ||
          a.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    if (sort === "name") list.sort((a, b) => a.filename.localeCompare(b.filename));
    else if (sort === "size") list.sort((a, b) => b.fileSize - a.fileSize);

    return list;
  }, [assets, activeCategory, activeTags, search, sort]);

  const totalInCategory = assets.filter(
    (a) => a.category === activeCategory
  ).length;

  const toggleTag = useCallback((tag: string) => {
    setActiveTags((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  }, []);

  const clearTags = useCallback(() => setActiveTags(new Set()), []);

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteDocRest(`assets/${deleteTarget.id}`);
    } catch (err) {
      console.error("Delete failed:", err);
    }
    setDeleteTarget(null);
    refresh();
  }

  return (
    <>
      <Topbar
        search={search}
        onSearchChange={setSearch}
        onUploadClick={() => setUploadOpen(true)}
        user={user}
        onSignOut={signOut}
      />

      <div className="mx-auto grid max-w-[1440px] grid-cols-[220px_1fr]">
        <Sidebar
          assets={assets}
          activeTags={activeTags}
          onToggleTag={toggleTag}
          onClearTags={clearTags}
        />

        <main className="px-10 pt-9 pb-20">
          {/* Page head */}
          <div className="mb-7 flex items-end justify-between border-b border-line pb-[22px]">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                VAULT · STAGE · ASSETS
              </div>
              <h1 className="-tracking-[0.02em] mt-2 text-4xl font-bold leading-none">
                Asset Library
              </h1>
              <div className="mt-2 max-w-[520px] text-[13px] text-ink-mid">
                Centralised drop for every brand artefact moving through the
                studio. Filed by category, surfaced by tag.
              </div>
            </div>
            <div className="flex gap-6">
              <div className="min-w-[96px] text-right">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                  ASSETS
                </div>
                <div className="-tracking-[0.01em] mt-1.5 text-2xl font-bold leading-none">
                  {assets.length}
                </div>
              </div>
            </div>
          </div>

          {/* Category cards */}
          <CategoryCards
            activeCategory={activeCategory}
            onSelect={setActiveCategory}
            assets={assets}
          />

          {/* Toolbar */}
          <div className="mb-[18px] flex items-center justify-between">
            <div className="flex items-center gap-[18px]">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-mid">
                SHOWING{" "}
                <b className="font-medium text-ink">
                  {String(filtered.length).padStart(2, "0")}
                </b>{" "}
                OF{" "}
                <b className="font-medium text-ink">
                  {String(totalInCategory).padStart(2, "0")}
                </b>
              </span>
              {activeTags.size > 0 && (
                <div className="flex gap-1.5">
                  {[...activeTags].map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1.5 border border-accent-border px-2 py-[3px] font-mono text-[10px] uppercase tracking-[0.06em] text-accent-ink"
                    >
                      {t}
                      <span
                        onClick={() => toggleTag(t)}
                        className="cursor-pointer text-ink-mid hover:text-accent-ink"
                      >
                        ✕
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {(["recent", "name", "size"] as SortMode[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setSort(s)}
                  className={`cursor-pointer border-none bg-transparent px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors ${sort === s ? "text-accent-ink" : "text-ink-mid hover:text-accent-ink"}`}
                >
                  {s}
                </button>
              ))}
              <div className="ml-1.5 flex border border-line-strong">
                {(["grid", "clean"] as ViewMode[]).map((v) => (
                  <button
                    key={v}
                    onClick={() => setView(v)}
                    className={`cursor-pointer border-none px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${view === v ? "bg-view-toggle-bg text-accent-ink" : "bg-transparent text-ink-mid"}`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                LOADING VAULT…
              </span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="animate-panel-in col-span-full border border-dashed border-line-strong px-5 py-[60px] text-center text-ink-mid">
              <b className="font-medium text-ink">
                No assets match the current filters.
              </b>
              <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-faint">
                Clear tags or adjust the search to widen the view.
              </div>
            </div>
          ) : view === "clean" ? (
            <div className="animate-panel-in grid grid-cols-5 gap-6 max-[1240px]:grid-cols-4 max-[900px]:grid-cols-3">
              {filtered.map((asset, i) => (
                <div
                  key={asset.id}
                  className="animate-fade-in group relative"
                  style={{ animationDelay: `${i * 20}ms` }}
                >
                  {asset.fileType.startsWith("image/") ? (
                    <img
                      src={thumbnailUrl(getAssetUrl(asset), 400)}
                      alt={asset.filename}
                      className="h-auto w-full object-contain"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex aspect-square items-center justify-center bg-panel">
                      <span className="font-mono text-[10px] uppercase text-ink-faint">
                        {asset.fileType.split("/")[1]}
                      </span>
                    </div>
                  )}
                  {/* Hover overlay with filename + actions */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-1 opacity-0 transition-all group-hover:translate-y-0 group-hover:opacity-100">
                    <div className="pointer-events-auto bg-ribbon-bg-strong px-2 py-1.5 backdrop-blur-sm">
                      <div className="truncate font-mono text-[9px] uppercase tracking-[0.06em] text-ink-mid">
                        {asset.filename}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="animate-panel-in grid grid-cols-4 gap-3.5 max-[1240px]:grid-cols-3">
              {filtered.map((asset, i) => (
                <AssetCard
                  key={asset.id}
                  asset={asset}
                  index={i}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          )}

          {/* Footer */}
          <div className="mt-12 flex items-center justify-between border-t border-line pt-[18px] font-mono text-[10px] uppercase tracking-[0.1em] text-ink-faint">
            <span>ARCADE VAULT · CREATIVE OPS</span>
            <span>24.7136°N · 46.6753°E · RIYADH</span>
            <span>BUILD 2026.05.21</span>
          </div>
        </main>
      </div>

      <UploadModal open={uploadOpen} onClose={() => { setUploadOpen(false); refresh(); }} />
      <DeleteDialog
        asset={deleteTarget}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
