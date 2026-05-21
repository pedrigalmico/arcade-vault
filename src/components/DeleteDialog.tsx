"use client";

import type { Asset } from "@/lib/types";

interface DeleteDialogProps {
  asset: Asset | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function DeleteDialog({
  asset,
  onConfirm,
  onCancel,
}: DeleteDialogProps) {
  if (!asset) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-sm border border-line bg-panel p-8">
        <h3 className="text-lg font-bold tracking-tight">Delete Asset</h3>
        <p className="mt-3 text-sm text-ink-mid">
          Are you sure you want to delete{" "}
          <strong className="text-ink">{asset.filename}</strong>? This action
          cannot be undone.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 cursor-pointer border border-line-strong bg-transparent py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-mid transition-colors hover:text-ink"
          >
            CANCEL
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 cursor-pointer border-none bg-red-600 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white transition-colors hover:bg-red-700"
          >
            DELETE
          </button>
        </div>
      </div>
    </div>
  );
}
