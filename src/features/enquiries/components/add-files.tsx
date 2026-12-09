"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

import { uploadEnquiryFiles, type UploadProgress } from "../upload";
import { FilePicker, UploadBar } from "./file-picker";

export function AddFiles({ enquiryId, room }: { enquiryId: string; room: number }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string>();
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [busy, start] = useTransition();

  if (room <= 0)
    return <p className="text-sm text-graphite">This enquiry has the most files allowed.</p>;

  return (
    <div className="space-y-3">
      <FilePicker
        files={files}
        onChange={setFiles}
        max={room}
        error={error}
        onError={setError}
        disabled={busy}
      />
      {progress && busy && <UploadBar {...progress} />}
      {result && <Notice tone={result.ok ? "ok" : "danger"}>{result.text}</Notice>}
      {files.length > 0 && (
        <Button
          type="button"
          size="sm"
          disabled={busy}
          onClick={() =>
            start(async () => {
              const up = await uploadEnquiryFiles(enquiryId, files, setProgress);
              setResult(
                up.ok
                  ? { ok: true, text: "Files added." }
                  : {
                      ok: false,
                      text:
                        up.message ??
                        `These files did not upload: ${up.failed.join(", ")}. Please try again.`,
                    },
              );
              if (up.ok) setFiles([]);
              router.refresh();
            })
          }
        >
          {busy ? "Uploading…" : `Upload ${files.length} file${files.length === 1 ? "" : "s"}`}
        </Button>
      )}
    </div>
  );
}
