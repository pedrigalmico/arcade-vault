import { NextRequest, NextResponse } from "next/server";

// Force Node.js runtime (Cloudinary SDK needs it)
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const folder = (formData.get("folder") as string) || "arcade-vault";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "Cloudinary not configured" },
        { status: 500 }
      );
    }

    // Determine resource type
    let resourceType = "image";
    if (file.type.startsWith("video/")) resourceType = "video";
    else if (
      !file.type.startsWith("image/") ||
      file.type === "image/vnd.adobe.photoshop"
    )
      resourceType = "raw";

    // Generate signature for signed upload
    const timestamp = Math.floor(Date.now() / 1000);
    const publicId = `${Date.now()}-${file.name.replace(/\.[^/.]+$/, "")}`;

    // Build params string for signature (alphabetical order)
    const paramsToSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}`;

    // Create SHA-1 signature
    const encoder = new TextEncoder();
    const data = encoder.encode(paramsToSign + apiSecret);
    const hashBuffer = await crypto.subtle.digest("SHA-1", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const signature = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

    // Upload via Cloudinary REST API
    const uploadForm = new FormData();
    uploadForm.append("file", file);
    uploadForm.append("api_key", apiKey);
    uploadForm.append("timestamp", String(timestamp));
    uploadForm.append("signature", signature);
    uploadForm.append("folder", folder);
    uploadForm.append("public_id", publicId);

    const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

    const res = await fetch(uploadUrl, {
      method: "POST",
      body: uploadForm,
    });

    if (!res.ok) {
      const errBody = await res.text();
      console.error("Cloudinary API error:", res.status, errBody);
      return NextResponse.json(
        { error: `Cloudinary error: ${res.status}` },
        { status: 500 }
      );
    }

    const result = await res.json();

    return NextResponse.json({
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes,
      resourceType: result.resource_type,
    });
  } catch (err) {
    console.error("Upload error:", err);
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
