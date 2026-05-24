"use client";

import { useState, useEffect, useCallback } from "react";
import { fetchCollectionRest } from "./firestore-rest";
import type { Asset } from "./types";

export function useAssets() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAssets = useCallback(async () => {
    try {
      const docs = await fetchCollectionRest("assets");
      const mapped: Asset[] = docs.map((doc) => {
        const d = doc.data;
        return {
          id: doc.id,
          filename: (d.filename as string) || "",
          category: (d.category as Asset["category"]) || "images",
          tags: (d.tags as string[]) || [],
          dateAdded: d.dateAdded,
          fileUrl: (d.fileUrl as string) || "",
          fileData: (d.fileData as string) || undefined,
          uploadedBy: (d.uploadedBy as string) || "",
          fileSize: (d.fileSize as number) || 0,
          fileType: (d.fileType as string) || "",
        } as Asset;
      });

      mapped.sort((a, b) => {
        const dateA = typeof a.dateAdded === "string" ? a.dateAdded : "";
        const dateB = typeof b.dateAdded === "string" ? b.dateAdded : "";
        return dateB.localeCompare(dateA);
      });

      setAssets(mapped);
    } catch (err) {
      console.error("Failed to fetch assets:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch once on mount — no polling
  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  return { assets, loading, refresh: fetchAssets };
}
