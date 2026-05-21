"use client";

import { useState, useRef, useCallback } from "react";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db, storage } from "@/lib/firebase";
import { CATEGORIES, type Asset } from "@/lib/types";
import { getCategoryFolder, formatFileSize } from "@/lib/utils";
import { X, Upload, FileUp, CheckCircle, AlertCircle, Trash2 } from "lucide-react";

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
}

interface FileStatus {
  file: File;
  progress: number;
  status: "pending" | "uploading" | "done" | "error";
  error?: string;
}

export default function UploadModal({ open, onClose }: UploadModalProps) {
  const [files, setFiles] = useState<FileStatus[]>([]);
  const [category, setCategory] = useState<Asset["category"]>("images");
  const [tags, setTags] = useState("");
  const [uploader, setUploader] = useState("mico");
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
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
    const additions: FileStatus[] = Array.from(newFiles).map((file) => ({
      file,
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

  function uploadSingleFile(
    fileStatus: FileStatus,
    index: number,
    parsedTags: string[],
    folder: string,
    uploaderName: string
  ): Promise<void> {
    return new Promise((resolve) => {
      const { file } = fileStatus;

      setFiles((prev) =>
        prev.map((f, i) => (i === index ? { ...f, status: "uploading" as const } : f))
      );

      const storageRef = ref(storage, `${folder}${Date.now()}_${file.name}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on(
        "state_changed",
        (snap) => {
          const pct = Math.round(
            (snap.bytesTransferred / snap.totalBytes) * 100
          );
          setFiles((prev) =>
            prev.map((f, i) => (i === index ? { ...f, progress: pct } : f))
          );
        },
        (error) => {
          setFiles((prev) =>
            prev.map((f, i) =>
              i === index
                ? { ...f, status: "error" as const, progress: 0, error: error.message }
                : f
            )
          );
          resolve();
        },
        async () => {
          try {
            const fileUrl = await getDownloadURL(uploadTask.snapshot.ref);
            await addDoc(collection(db, "assets"), {
              filename: file.name,
              category,
              tags: parsedTags,
              dateAdded: serverTimestamp(),
              fileUrl,
              uploadedBy: uploaderName,
              fileSize: file.size,
              fileType: file.type,
            });
            setFiles((prev) =>
              prev.map((f, i) =>
                i === index ? { ...f, status: "done" as const, progress: 100 } : f
              )
            );
          } catch (err) {
            setFiles((prev) =>
              prev.map((f, i) =>
                i === index
                  ? { ...f, status: "error" as const, error: String(err) }
                  : f
              )
            );
          }
          resolve();
        }
      );
    });
  }

  async function handleUpload() {
    if (files.length === 0) return;
    setUploading(true);

    const folder = getCategoryFolder(category);
    const parsedTags = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const uploaderName = uploader || "mico";

    const pending = files
      .map((f, i) => ({ f, i }))
      .filter(({ f }) => f.status === "pending" || f.status === "error");

    // Upload 3 at a time for speed
    const concurrency = 3;
    for (let start = 0; start < pending.length; start += concurrency) {
      const batch = pending.slice(start, start + concurrency);
      await Promise.all(
        batch.map(({ f, i }) =>
          uploadSingleFile(f, i, parsedTags, folder, uploaderName)
        )
      );
    }

    setUploading(false);
  }

  if (!open) return null;

  const allDone = totalFiles > 0 && doneCount + errorCount === totalFiles && !uploading;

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
            SELECT MULTIPLE · ANY FORMAT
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
                ) : (
                  <FileUp className="h-3.5 w-3.5 shrink-0 text-ink-faint" />
                )}

                <span className="flex-1 truncate text-[12px] font-medium">
                  {f.file.name}
                </span>

                <span className="font-mono text-[10px] text-ink-faint">
                  {formatFileSize(f.file.size)}
                </span>

                {f.status === "uploading" && (
                  <span className="w-10 text-right font-mono text-[10px] text-accent-ink">
                    {f.progress}%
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
          <div className="mb-4 flex items-center gap-2">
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
        <div className="mt-6 flex gap-3">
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
              disabled={files.length === 0 || uploading || files.every((f) => f.status === "done")}
              className="w-full cursor-pointer bg-accent py-3 font-sans text-[11px] font-bold uppercase tracking-[0.16em] text-upload-text transition-colors hover:bg-upload-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              {uploading
                ? `UPLOADING · ${doneCount}/${totalFiles}`
                : `UPLOAD ${files.filter((f) => f.status === "pending" || f.status === "error").length} ASSET${files.filter((f) => f.status === "pending" || f.status === "error").length !== 1 ? "S" : ""}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
