"use client";

import { Download, Eye, Trash2, Film, Image, Smile, Share2 } from "lucide-react";
import type { Asset } from "@/lib/types";
import { formatFileSize, formatDate, downloadFile, getAssetUrl } from "@/lib/utils";
import { thumbnailUrl } from "@/lib/cloudinary";

interface AssetCardProps {
  asset: Asset;
  index: number;
  onDelete: (asset: Asset) => void;
}

function CategoryIcon({ category }: { category: string }) {
  const cls = "h-10 w-10 text-ink-faint opacity-60";
  switch (category) {
    case "video":
      return <Film className={cls} />;
    case "stickers":
      return <Smile className={cls} />;
    case "social":
      return <Share2 className={cls} />;
    default:
      return <Image className={cls} />;
  }
}

function isPreviewableImage(fileType: string) {
  return fileType.startsWith("image/");
}

function isPreviewableVideo(fileType: string) {
  return fileType.startsWith("video/");
}

export default function AssetCard({ asset, index, onDelete }: AssetCardProps) {
  const dateObj = asset.dateAdded ? new Date(asset.dateAdded) : new Date();
  const url = getAssetUrl(asset);
  const thumb = thumbnailUrl(url, 600); // optimized for grid

  function handleDownload() {
    downloadFile(url, asset.filename); // downloads original quality
  }

  function handleView() {
    window.open(url, "_blank"); // opens original quality
  }

  return (
    <article
      className="group animate-fade-in flex flex-col bg-panel transition-colors hover:bg-asset-hover"
      style={{ animationDelay: `${index * 30}ms` }}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-thumb-bg">
        {isPreviewableImage(asset.fileType) ? (
          <img
            src={thumb}
            alt={asset.filename}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : isPreviewableVideo(asset.fileType) ? (
          <video
            src={url}
            className="h-full w-full object-cover"
            muted
            preload="metadata"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <CategoryIcon category={asset.category} />
          </div>
        )}

        <span className="absolute top-2.5 left-2.5 bg-ribbon-bg px-[7px] py-[3px] font-mono text-[9px] uppercase tracking-[0.14em] text-ink backdrop-blur-[2px]">
          {asset.fileType.split("/")[1]?.toUpperCase() || asset.category.toUpperCase()}
        </span>

        <div className="absolute top-2.5 right-2.5 flex gap-1.5 opacity-0 -translate-y-0.5 transition-all group-hover:opacity-100 group-hover:translate-y-0">
          <button
            onClick={handleView}
            className="grid h-[26px] w-[26px] cursor-pointer place-items-center border-none bg-ribbon-bg text-ink transition-colors hover:bg-ribbon-bg-strong hover:text-accent-ink"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleDownload}
            className="grid h-[26px] w-[26px] cursor-pointer place-items-center border-none bg-ribbon-bg text-ink transition-colors hover:bg-ribbon-bg-strong hover:text-accent-ink"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onDelete(asset)}
            className="grid h-[26px] w-[26px] cursor-pointer place-items-center border-none bg-ribbon-bg text-ink transition-colors hover:bg-ribbon-bg-strong hover:text-red-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2 px-3.5 py-3">
        <div className="flex items-baseline justify-between gap-2.5">
          <span className="-tracking-[0.005em] flex-1 truncate text-[13px] font-medium">
            {asset.filename}
          </span>
          <span className="font-mono text-[10px] tracking-[0.04em] text-ink-faint">
            {formatFileSize(asset.fileSize)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-mid">
            {formatDate(dateObj)} · {asset.uploadedBy}
          </span>
          {asset.tags[0] && (
            <span className="border border-line-strong px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-mid">
              {asset.tags[0]}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
