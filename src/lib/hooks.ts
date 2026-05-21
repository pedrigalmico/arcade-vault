"use client";

import { useState, useEffect } from "react";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  where,
  type QueryConstraint,
} from "firebase/firestore";
import { db } from "./firebase";
import type { Asset } from "./types";

export function useAssets(category?: Asset["category"]) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const constraints: QueryConstraint[] = [orderBy("dateAdded", "desc")];
    if (category) {
      constraints.unshift(where("category", "==", category));
    }

    const q = query(collection(db, "assets"), ...constraints);
    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Asset);
      setAssets(docs);
      setLoading(false);
    });

    return unsub;
  }, [category]);

  return { assets, loading };
}
