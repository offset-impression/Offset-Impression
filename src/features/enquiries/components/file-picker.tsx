"use client";

import { useId, useRef } from "react";

import {
  ARTWORK_ACCEPT,
  FILE_RULES_TEXT,
  MAX_ENQUIRY_FILES,
  checkArtworkFile,
  formatBytes,
} from "../schemas";

/** Choose artwork files; shows the list with sizes and lets the person remove one. */
export function FilePicker({
  files,
  onChange,
  max = MAX_ENQUIRY_FILES,
  error,
  onError,
  disabled,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  max?: number;
  error?: string;
  onError: (message: string | undefined) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const add = (picked: File[]) => {
    const problem = picked.map(checkArtworkFile).find(Boolean);
    if (problem) return onError(problem);
    const next = [
      ...files,
      ...picked.filter((p) => !files.some((f) => f.name === p.name && f.size === p.size)),
    ];
    if (next.length > max) return onError(`You can attach up to ${max} files.`);
    onError(undefined);
    onChange(next);
  };
  return (
    <div>
      <label
        htmlFor={id}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-rule bg-card px-4 py-6 text-center text-sm hover:border-copper ${disabled ? "pointer-events-none opacity-50" : ""}`}
      >
        <span className="font-medium text-copper">Choose files</span>
        <span className="mt-1 text-xs text-graphite">{FILE_RULES_TEXT}</span>
      </label>
      <input
        id={id}
        ref={input}
        type="file"
        multiple
        accept={ARTWORK_ACCEPT}
        className="sr-only"
        disabled={disabled}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => {
          add(Array.from(e.target.files ?? []));
          if (input.current) input.current.value = "";
        }}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      {files.length > 0 && (
        <ul className="mt-3 divide-y divide-rule rounded-md border border-rule bg-card text-sm">
          {files.map((f) => (
            <li
              key={`${f.name}-${f.size}`}
              className="flex items-center justify-between gap-3 px-3 py-2"
            >
              <span className="min-w-0 truncate">{f.name}</span>
              <span className="flex shrink-0 items-center gap-3 text-xs text-graphite">
                {formatBytes(f.size)}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange(files.filter((x) => x !== f))}
                  className="text-danger hover:underline"
                  aria-label={`Remove ${f.name}`}
                >
                  Remove
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function UploadBar({ done, total, file }: { done: number; total: number; file: string }) {
  const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return (
    <div className="space-y-1.5" role="status" aria-live="polite">
      <p className="text-sm">
        Uploading {file}… {pct}%
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-paper-2">
        <div className="h-full bg-copper transition-[width]" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-graphite">
        Keep this page open. If your connection drops, the upload continues where it stopped.
      </p>
    </div>
  );
}
