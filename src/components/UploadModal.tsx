"use client";

import { useState, useRef, useCallback } from "react";
import { addDocRest } from "@/lib/firestore-rest";
import { compressImage } from "@/lib/cloudinary";
import { CATEGORIES, type Asset } from "@/lib/types";
import { formatFileSize } from "@/lib/utils";
import {
  X,
  Upload,
  FileUp,
  CheckCircle,
  AlertCircle,
  Trash2,
  Zap,
} from "lucide-react";

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
}

interface FileEntry {
  file: File;
  originalSize: number;
  compressedSize?: number;
  progress: number;
  status: "pending" | "compressing" | "uploading" | "done" | "error";
  error?: string;
}

// Cloudinary free tier: 10MB per file (after compression)
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function UploadModal({ open, onClose }: UploadModalProps) {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [category, setCategory] = useState<Asset["category"]>("images");
  const [tags, setTags] = useState("");
  const [uploader, setUploader] = useState("mico");
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [totalSaved, setTotalSaved] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const totalFiles = files.length;
  const doneCount = files.filter((f) => f.status === "done").length;
  const errorCount = files.filter((f) => f.status === "error").length;
  const overallProgress =
    totalFiles > 0
      ? Math.round(files.reduce((sum, f) => sum + f.progress, 0) / totalFiles)
      : 0;

  const reset = useCallback(() => {
    setFiles([]);
    setTags("");
    setUploading(false);
    setTotalSaved(0);
  }, []);

  function handleClose() {
    if (uploading) return;
    reset();
    onClose();
  }

  function handleDrag(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  }

  function addFiles(newFiles: FileList | File[]) {
    const additions: FileEntry[] = Array.from(newFiles).map((file) => ({
      file,
      originalSize: file.size,
      progress: 0,
      status: "pending" as const,
    }));
    setFiles((prev) => [...prev, ...additions]);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files?.length) {
      addFiles(e.target.files);
      e.target.value = "";
    }
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  function clearDone() {
    setFiles((prev) => prev.filter((f) => f.status !== "done"));
  }

  function updateFile(index: number, update: Partial<FileEntry>) {
    setFiles((prev) =>
      prev.map((f, i) => (i === index ? { ...f, ...update } : f))
    );
  }

  async function handleUpload() {
    if (files.length === 0) return;
    setUploading(true);
    setTotalSaved(0);

    const parsedTags = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const uploaderName = uploader || "mico";
    const cat = category;

    const toUpload: number[] = [];
    files.forEach((f, i) => {
      if (f.status === "pending" || f.status === "error") {
        toUpload.push(i);
      }
    });

    let saved = 0;

    for (const idx of toUpload) {
      const entry = files[idx];
      if (!entry) continue;
      let { file } = entry;

      try {
        // Step 1: Compress image
        updateFile(idx, { status: "compressing", progress: 5 });

        const { compressed, savedBytes, skipped } = await compressImage(file);
        if (!skipped) {
          file = compressed;
          saved += savedBytes;
          setTotalSaved(saved);
          updateFile(idx, {
            compressedSize: compressed.size,
            progress: 15,
          });
        } else {
          updateFile(idx, { progress: 15 });
        }

        // Check size after compression
        if (file.size > MAX_FILE_SIZE) {
          throw new Error(
            `Still too large after compression (${formatFileSize(file.size)})`
          );
        }

        // Step 2: Upload to Cloudinary
        updateFile(idx, { status: "uploading", progress: 20 });

        const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
        const resourceType = file.type.startsWith("video/")
          ? "video"
          : file.type.startsWith("image/")
            ? "image"
            : "raw";

        const formData = new FormData();
        formData.append("file", file);
        formData.append("upload_preset", "arcade_vault");
        formData.append("folder", `arcade-vault/${cat}`);

        const res = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
          { method: "POST", body: formData }
        );

        updateFile(idx, { progress: 70 });

        if (!res.ok) {
          const errData = await res.json().catch(() => null);
          throw new Error(
            errData?.error?.message || `Upload failed (${res.status})`
          );
        }

        const data = await res.json();

        updateFile(idx, { progress: 85 });

        // Step 3: Save metadata to Firestore
        await addDocRest("assets", {
          filename: entry.file.name,
          category: cat,
          tags: parsedTags,
          fileUrl: data.secure_url,
          uploadedBy: uploaderName,
          fileSize: data.bytes,
          originalSize: entry.originalSize,
          fileType: entry.file.type,
        });

        updateFile(idx, { status: "done", progress: 100 });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`Upload failed for ${entry.file.name}:`, msg);
        updateFile(idx, { status: "error", progress: 0, error: msg });
      }

      await new Promise((r) => setTimeout(r, 200));
    }

    setUploading(false);
  }

  if (!open) return null;

  const allDone =
    totalFiles > 0 && doneCount + errorCount === totalFiles && !uploading;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-xl bg-panel border border-line p-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight">
            Upload Assets
            {totalFiles > 0 && (
              <span className="ml-2 font-mono text-[10px] font-normal tracking-[0.1em] text-ink-mid">
                {totalFiles} FILE{totalFiles !== 1 ? "S" : ""}
              </span>
            )}
          </h2>
          <button
            onClick={handleClose}
            className="grid h-8 w-8 cursor-pointer place-items-center border-none bg-transparent text-ink-mid transition-colors hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Dropzone */}
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`mb-4 flex cursor-pointer flex-col items-center justify-center border border-dashed p-8 transition-colors ${dragActive ? "border-accent bg-accent-dim" : "border-line-strong hover:border-accent-border"}`}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            onChange={handleFileInput}
          />
          <Upload className="mb-2 h-7 w-7 text-ink-faint" />
          <span className="text-sm text-ink-mid">
            Drop files here or click to browse
          </span>
          <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-faint">
            AUTO-COMPRESSED · ANY SIZE
          </span>
        </div>

        {/* File list */}
        {files.length > 0 && (
          <div className="mb-4 max-h-[240px] overflow-y-auto border border-line">
            {files.map((f, i) => (
              <div
                key={`${f.file.name}-${i}`}
                className="flex items-center gap-3 border-b border-line px-3 py-2 last:border-b-0"
              >
                {f.status === "done" ? (
                  <CheckCircle className="h-3.5 w-3.5 shrink-0 text-green-500" />
                ) : f.status === "error" ? (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-500" />
                ) : f.status === "compressing" ? (
                  <Zap className="h-3.5 w-3.5 shrink-0 animate-pulse text-amber-400" />
                ) : f.status === "uploading" ? (
                  <div className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                ) : (
                  <FileUp className="h-3.5 w-3.5 shrink-0 text-ink-faint" />
                )}

                <span className="flex-1 truncate text-[12px] font-medium">
                  {f.file.name}
                </span>

                {/* Size info with compression savings */}
                <span className="font-mono text-[10px] text-ink-faint">
                  {f.compressedSize && f.compressedSize < f.originalSize ? (
                    <>
                      <span className="line-through opacity-50">
                        {formatFileSize(f.originalSize)}
                      </span>{" "}
                      <span className="text-green-500">
                        {formatFileSize(f.compressedSize)}
                      </span>
                    </>
                  ) : (
                    formatFileSize(f.originalSize)
                  )}
                </span>

                {f.status === "compressing" && (
                  <span className="font-mono text-[10px] text-amber-400">
                    COMPRESSING
                  </span>
                )}

                {f.status === "uploading" && (
                  <span className="w-10 text-right font-mono text-[10px] text-accent-ink">
                    {f.progress}%
                  </span>
                )}

                {f.status === "error" && (
                  <span
                    className="max-w-[120px] truncate font-mono text-[9px] text-red-500"
                    title={f.error}
                  >
                    {f.error}
                  </span>
                )}

                {f.status === "pending" && !uploading && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(i);
                    }}
                    className="grid h-5 w-5 shrink-0 cursor-pointer place-items-center border-none bg-transparent text-ink-faint hover:text-red-500"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Overall progress */}
        {uploading && (
          <div className="mb-4">
            <div className="meter">
              <i
                style={{
                  width: `${overallProgress}%`,
                  transition: "width 200ms",
                }}
              />
            </div>
            <span className="mt-1.5 block font-mono text-[10px] text-ink-mid">
              UPLOADING · {doneCount} OF {totalFiles} COMPLETE · {overallProgress}%
            </span>
          </div>
        )}

        {allDone && (
          <div className="mb-4 flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-green-500">
                {doneCount} UPLOADED
                {errorCount > 0 && ` · ${errorCount} FAILED`}
              </span>
              {doneCount > 0 && (
                <button
                  onClick={clearDone}
                  className="ml-auto cursor-pointer border-none bg-transparent font-mono text-[10px] uppercase tracking-[0.1em] text-ink-mid hover:text-accent-ink"
                >
                  CLEAR DONE
                </button>
              )}
            </div>
            {totalSaved > 0 && (
              <div className="flex items-center gap-1.5 pl-6">
                <Zap className="h-3 w-3 text-green-500" />
                <span className="font-mono text-[10px] text-green-500">
                  SAVED {formatFileSize(totalSaved)} WITH COMPRESSION
                </span>
              </div>
            )}
          </div>
        )}

        {/* Fields */}
        <div className="flex flex-col gap-4">
          <div>
            <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
              Category
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as Asset["category"])
              }
              className="w-full border border-line-strong bg-panel-2 px-3 py-2.5 font-sans text-sm text-ink outline-none transition-colors focus:border-accent"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.num} · {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="al hilal, chibi, player art"
              className="w-full border border-line-strong bg-panel-2 px-3 py-2.5 font-sans text-sm text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
              Uploaded by
            </label>
            <input
              type="text"
              value={uploader}
              onChange={(e) => setUploader(e.target.value)}
              placeholder="mico"
              className="w-full border border-line-strong bg-panel-2 px-3 py-2.5 font-sans text-sm text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="mt-6">
          {allDone ? (
            <button
              onClick={handleClose}
              className="w-full cursor-pointer bg-accent py-3 font-sans text-[11px] font-bold uppercase tracking-[0.16em] text-upload-text transition-colors hover:bg-upload-hover"
            >
              DONE
            </button>
          ) : (
            <button
              onClick={handleUpload}
              disabled={
                files.length === 0 ||
                uploading ||
                files.every((f) => f.status === "done")
              }
              className="w-full cursor-pointer bg-accent py-3 font-sans text-[11px] font-bold uppercase tracking-[0.16em] text-upload-text transition-colors hover:bg-upload-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              {uploading
                ? `UPLOADING · ${doneCount}/${totalFiles}`
                : `UPLOAD ${files.filter((f) => f.status === "pending" || f.status === "error").length} ASSETS`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
