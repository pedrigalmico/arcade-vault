import type { Timestamp } from "firebase/firestore";

export interface Asset {
  id: string;
  filename: string;
  category: "images" | "video" | "stickers" | "social";
  tags: string[];
  dateAdded: Timestamp;
  fileUrl: string;
  uploadedBy: string;
  fileSize: number;
  fileType: string;
}

export interface Category {
  id: Asset["category"];
  num: string;
  name: string;
  fmt: string;
}

export const CATEGORIES: Category[] = [
  { id: "images", num: "01", name: "Images", fmt: "JPG · PNG · WEBP · TIFF" },
  { id: "video", num: "02", name: "Video", fmt: "MP4 · MOV · WEBM" },
  { id: "stickers", num: "03", name: "Stickers", fmt: "PNG · WEBP · LOTTIE" },
  { id: "social", num: "04", name: "Social Media Artworks", fmt: "PNG · PSD · FIG" },
];
