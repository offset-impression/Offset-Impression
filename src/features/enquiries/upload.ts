"use client";

import { Upload } from "tus-js-client";

import { publicEnv } from "@/lib/env/public";
import { createClient } from "@/lib/supabase/client";

import { prepareEnquiryUploads, registerEnquiryUploads, type UploadSlot } from "./actions";

/** Supabase Storage needs exactly 6 MB chunks for resumable uploads. */
const CHUNK = 6 * 1024 * 1024;

export function uploadOne(
  file: File,
  path: string,
  token: string,
  onProgress: (sent: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const upload = new Upload(file, {
      endpoint: `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/upload/resumable`,
      retryDelays: [0, 2000, 5000, 10000, 20000],
      headers: {
        authorization: `Bearer ${token}`,
        apikey: publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        "x-upsert": "false",
      },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      metadata: {
        bucketName: "artwork",
        objectName: path,
        contentType: file.type || "application/octet-stream",
        cacheControl: "3600",
      },
      chunkSize: CHUNK,
      onError: reject,
      onProgress: (sent) => onProgress(sent),
      onSuccess: () => resolve(),
    });
    // Picks up where an interrupted upload of the same file stopped (patchy mobile data).
    upload.findPreviousUploads().then((previous) => {
      if (previous.length) upload.resumeFromPreviousUpload(previous[0]);
      upload.start();
    }, reject);
  });
}

/** The signed-in user's access token, for uploads that go straight to storage. */
export async function accessToken() {
  const { data } = await createClient().auth.getSession();
  return data.session?.access_token ?? null;
}

export type UploadProgress = { done: number; total: number; file: string };

/**
 * Uploads files to an enquiry: makes a slot per file, sends each file straight to private
 * storage (resumable), then records the files that arrived. Returns the names that failed.
 */
export async function uploadEnquiryFiles(
  enquiryId: string,
  files: File[],
  onProgress: (p: UploadProgress) => void,
): Promise<{ ok: boolean; message?: string; failed: string[] }> {
  if (!files.length) return { ok: true, failed: [] };
  const prepared = await prepareEnquiryUploads(
    enquiryId,
    files.map((f) => ({ name: f.name, size: f.size })),
  );
  if (!prepared.ok)
    return { ok: false, message: prepared.message, failed: files.map((f) => f.name) };

  const token = await accessToken();
  if (!token)
    return { ok: false, message: "Please sign in again.", failed: files.map((f) => f.name) };

  const total = files.reduce((n, f) => n + f.size, 0);
  let finished = 0;
  const arrived: UploadSlot[] = [];
  const failed: string[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const slot = prepared.slots[i];
    try {
      await uploadOne(file, slot.path, token, (sent) =>
        onProgress({ done: finished + sent, total, file: file.name }),
      );
      arrived.push(slot);
    } catch {
      failed.push(file.name);
    }
    finished += file.size;
    onProgress({ done: finished, total, file: file.name });
  }
  const saved = await registerEnquiryUploads(enquiryId, arrived);
  if (!saved.ok) return { ok: false, message: saved.message, failed: files.map((f) => f.name) };
  return { ok: failed.length === 0, failed };
}
