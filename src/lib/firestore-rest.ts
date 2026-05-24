/**
 * Direct Firestore REST API writes.
 * Bypasses the JS SDK entirely — no WebChannel, no long-polling issues.
 */

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!;
const API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY!;

const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

interface FirestoreField {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  arrayValue?: { values: FirestoreField[] };
  mapValue?: { fields: Record<string, FirestoreField> };
}

/** Convert a plain JS value to a Firestore REST field */
function toField(value: unknown): FirestoreField {
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "number") {
    if (Number.isInteger(value)) return { integerValue: String(value) };
    return { doubleValue: value };
  }
  if (typeof value === "boolean") return { booleanValue: value };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(toField) } };
  }
  if (value instanceof Date) {
    return { timestampValue: value.toISOString() };
  }
  if (value && typeof value === "object") {
    const fields: Record<string, FirestoreField> = {};
    for (const [k, v] of Object.entries(value)) {
      fields[k] = toField(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

/** Add a document to a collection via REST. Returns the document ID. */
export async function addDocRest(
  collectionPath: string,
  data: Record<string, unknown>
): Promise<string> {
  // Add server timestamp
  const now = new Date().toISOString();
  const withTimestamp = { ...data, dateAdded: new Date(now) };

  const fields: Record<string, FirestoreField> = {};
  for (const [key, value] of Object.entries(withTimestamp)) {
    fields[key] = toField(value);
  }

  const url = `${BASE}/${collectionPath}?key=${API_KEY}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Firestore write failed (${res.status}): ${err}`);
  }

  const doc = await res.json();
  // name looks like "projects/.../documents/assets/DOC_ID"
  const docId = doc.name.split("/").pop();
  return docId;
}

/** Fetch all documents from a collection via REST */
export async function fetchCollectionRest(
  collectionPath: string
): Promise<{ id: string; data: Record<string, unknown> }[]> {
  // Use pageSize of 300 (max is 300 for REST API)
  const url = `${BASE}/${collectionPath}?key=${API_KEY}&pageSize=300`;

  const res = await fetch(url);

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Firestore read failed (${res.status}): ${err}`);
  }

  const body = await res.json();
  const documents = body.documents || [];

  return documents.map((doc: { name: string; fields: Record<string, FirestoreField> }) => {
    const id = doc.name.split("/").pop()!;
    const data: Record<string, unknown> = {};

    if (doc.fields) {
      for (const [key, field] of Object.entries(doc.fields)) {
        data[key] = fromField(field);
      }
    }

    return { id, data };
  });
}

/** Convert a Firestore REST field back to a plain JS value */
function fromField(field: FirestoreField): unknown {
  if (field.stringValue !== undefined) return field.stringValue;
  if (field.integerValue !== undefined) return Number(field.integerValue);
  if (field.doubleValue !== undefined) return field.doubleValue;
  if (field.booleanValue !== undefined) return field.booleanValue;
  if (field.timestampValue !== undefined) return field.timestampValue;
  if (field.arrayValue) {
    return (field.arrayValue.values || []).map(fromField);
  }
  if (field.mapValue) {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(field.mapValue.fields || {})) {
      obj[k] = fromField(v);
    }
    return obj;
  }
  return null;
}

/** Delete a document via REST */
export async function deleteDocRest(documentPath: string): Promise<void> {
  const url = `${BASE}/${documentPath}?key=${API_KEY}`;

  const res = await fetch(url, { method: "DELETE" });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Firestore delete failed (${res.status}): ${err}`);
  }
}
