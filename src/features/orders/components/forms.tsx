"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { FilePicker, UploadBar } from "@/features/enquiries/components/file-picker";
import { accessToken, uploadOne, type UploadProgress } from "@/features/enquiries/upload";
import type { ActionState } from "@/lib/action";

import {
  changeOrderStatus,
  decideArtwork,
  postOrderUpdate,
  prepareOrderArtwork,
  registerOrderArtwork,
  setDispatchDate,
} from "../actions";
import { MOVE_LABEL, ORDER_STATUS, type OrderStatus } from "../schemas";

const IDLE: ActionState = {};

/** One file for one order item: a proof (staff) or a revised file (customer). */
export function ArtworkUpload({
  artworkId,
  orderId,
  label,
  noteLabel,
}: {
  artworkId: string;
  orderId: string;
  label: string;
  noteLabel: string;
}) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [busy, start] = useTransition();
  const id = `up-${artworkId.slice(0, 8)}`;

  const send = () =>
    start(async () => {
      setResult(null);
      const file = files[0];
      const prepared = await prepareOrderArtwork(artworkId, { name: file.name, size: file.size });
      if (!prepared.ok) return setResult({ ok: false, text: prepared.message });
      const token = await accessToken();
      if (!token) return setResult({ ok: false, text: "Please sign in again." });
      try {
        await uploadOne(file, prepared.path, token, (sent) =>
          setProgress({ done: sent, total: file.size, file: file.name }),
        );
      } catch {
        return setResult({ ok: false, text: "The file did not upload. Please try again." });
      }
      const saved = await registerOrderArtwork({
        artworkId,
        orderId,
        path: prepared.path,
        fileName: file.name,
        note,
      });
      if (!saved.ok) return setResult({ ok: false, text: saved.message ?? "Please try again." });
      setFiles([]);
      setNote("");
      setResult({ ok: true, text: "Uploaded." });
      router.refresh();
    });

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">{label}</p>
      <FilePicker
        files={files}
        onChange={setFiles}
        max={1}
        error={error}
        onError={setError}
        disabled={busy}
      />
      {files.length > 0 && (
        <>
          <Field label={noteLabel} htmlFor={`${id}-note`} optional>
            <Textarea
              id={`${id}-note`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={2000}
              className="min-h-16"
            />
          </Field>
          {progress && busy && <UploadBar {...progress} />}
          <Button type="button" size="sm" disabled={busy} onClick={send}>
            {busy ? "Uploading…" : "Upload"}
          </Button>
        </>
      )}
      {result && <Notice tone={result.ok ? "ok" : "danger"}>{result.text}</Notice>}
    </div>
  );
}

export function DecisionForm({
  orderId,
  versionId,
  versionNo,
  onBehalf = false,
}: {
  orderId: string;
  versionId: string;
  versionNo: number;
  onBehalf?: boolean;
}) {
  const [state, action] = useActionState(decideArtwork, IDLE);
  const [mode, setMode] = useState<"approve" | "changes">("approve");
  if (state.ok) return <FormMessage state={state} />;
  const id = `dec-${versionId.slice(0, 8)}`;
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-3 rounded-md border border-copper/40 bg-copper/5 p-4">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="versionId" value={versionId} />
      {onBehalf && <input type="hidden" name="onBehalf" value="1" />}
      <input
        type="hidden"
        name="decision"
        value={mode === "approve" ? "approved" : "changes_requested"}
      />
      <p className="text-sm font-medium">
        {onBehalf
          ? `Record the customer's decision on proof ${versionNo}`
          : `Your decision on proof ${versionNo}`}
      </p>
      <FormMessage state={state} />
      <div className="flex gap-4 text-sm" role="radiogroup" aria-label="Decision">
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name={`${id}-mode`}
            checked={mode === "approve"}
            onChange={() => setMode("approve")}
          />
          Approve
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name={`${id}-mode`}
            checked={mode === "changes"}
            onChange={() => setMode("changes")}
          />
          Request changes
        </label>
      </div>
      {(mode === "changes" || onBehalf) && (
        <Field
          label={onBehalf ? "How did the customer decide? (required)" : "What should change?"}
          htmlFor={`${id}-comment`}
          error={e.comment}
        >
          <Textarea
            id={`${id}-comment`}
            name="comment"
            maxLength={4000}
            className="min-h-20"
            aria-invalid={Boolean(e.comment) || undefined}
            aria-describedby={e.comment ? `${id}-comment-error` : undefined}
          />
        </Field>
      )}
      {mode === "approve" && !onBehalf && (
        <p className="text-xs text-graphite">
          Please check spelling, colours, sizes and quantities. We print exactly what you approve.
        </p>
      )}
      <SubmitButton size="sm" pendingText="Saving…">
        {mode === "approve" ? "Approve proof" : "Send change request"}
      </SubmitButton>
    </form>
  );
}

export function StatusForm({
  orderId,
  moves,
  resumeTo,
}: {
  orderId: string;
  moves: OrderStatus[];
  /** Set while on hold: the step the order returns to. */
  resumeTo?: OrderStatus | null;
}) {
  const [state, action] = useActionState(changeOrderStatus, IDLE);
  const [to, setTo] = useState<OrderStatus | "">(moves[0] ?? "");
  const [pending, start] = useTransition();
  if (!moves.length) return <p className="text-sm text-graphite">No further steps.</p>;
  const needsNote = to === "on_hold" || to === "cancelled";
  return (
    <form
      // Submitted by hand so React does not reset the form: the chosen step and note stay
      // in place when the database refuses a move (a production gate, say).
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        start(() => action(data));
      }}
      className="space-y-3"
    >
      <input type="hidden" name="orderId" value={orderId} />
      <FormMessage state={state} />
      <Field label="Next step" htmlFor="status-to">
        <Select
          id="status-to"
          name="to"
          value={to}
          onChange={(e) => setTo(e.target.value as OrderStatus)}
        >
          {moves.map((m) => (
            <option key={m} value={m}>
              {m === resumeTo
                ? `Resume (${ORDER_STATUS[m].label})`
                : (MOVE_LABEL[m] ?? ORDER_STATUS[m].label)}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label={needsNote ? "Reason (the customer sees this)" : "Note for the customer"}
        htmlFor="status-note"
        optional={!needsNote}
        error={state.fieldErrors?.note}
      >
        <Textarea id="status-note" name="note" maxLength={2000} className="min-h-16" />
      </Field>
      <SubmitButton size="sm" pendingText="Saving…" disabled={pending}>
        {pending ? "Saving…" : "Update status"}
      </SubmitButton>
    </form>
  );
}

export function UpdateForm({ orderId }: { orderId: string }) {
  const [state, action] = useActionState(postOrderUpdate, IDLE);
  return (
    <form action={action} className="space-y-3" key={state.ok ? state.message : "u"}>
      <input type="hidden" name="orderId" value={orderId} />
      <FormMessage state={state} />
      <Field
        label="Message to the customer"
        htmlFor="update-message"
        error={state.fieldErrors?.message}
        hint="Appears on the customer's order timeline."
      >
        <Textarea id="update-message" name="message" maxLength={2000} className="min-h-16" />
      </Field>
      <SubmitButton size="sm" variant="secondary" pendingText="Posting…">
        Post update
      </SubmitButton>
    </form>
  );
}

export function DispatchDateForm({ orderId, initial }: { orderId: string; initial: string }) {
  const [state, action] = useActionState(setDispatchDate, IDLE);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <Field label="Estimated dispatch date" htmlFor="dispatch-date" optional>
        <Input id="dispatch-date" name="date" type="date" defaultValue={initial} />
      </Field>
      <SubmitButton size="sm" variant="secondary" pendingText="Saving…">
        Save
      </SubmitButton>
      <div className="w-full">
        <FormMessage state={state} />
      </div>
    </form>
  );
}
