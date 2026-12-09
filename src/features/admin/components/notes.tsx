"use client";

import { useActionState } from "react";

import { Field, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { addInternalNote, closeEnquiry } from "@/features/enquiries/actions";
import type { ActionState } from "@/lib/action";

const IDLE: ActionState = {};

export function NoteForm({
  entityType,
  entityId,
  path,
}: {
  entityType: string;
  entityId: string;
  path: string;
}) {
  const [state, action] = useActionState(addInternalNote, IDLE);
  return (
    <form action={action} className="space-y-3" key={state.ok ? state.message : "f"}>
      <input type="hidden" name="entityType" value={entityType} />
      <input type="hidden" name="entityId" value={entityId} />
      <input type="hidden" name="path" value={path} />
      <FormMessage state={state} />
      <Field label="Add a note (staff only)" htmlFor="note-body" error={state.fieldErrors?.body}>
        <Textarea
          id="note-body"
          name="body"
          defaultValue={state.ok ? "" : state.values?.body}
          className="min-h-20"
        />
      </Field>
      <SubmitButton size="sm" pendingText="Adding…">
        Add note
      </SubmitButton>
    </form>
  );
}

export function CloseEnquiryForm({ id }: { id: string }) {
  const [state, action] = useActionState(closeEnquiry, IDLE);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <FormMessage state={state} />
      <Field
        label="Reason (the customer sees this)"
        htmlFor="close-reason"
        error={state.fieldErrors?.reason}
        hint="e.g. We do not produce this item. / Duplicate of ENQ-2026-00012."
      >
        <Textarea
          id="close-reason"
          name="reason"
          defaultValue={state.values?.reason}
          className="min-h-20"
        />
      </Field>
      <SubmitButton size="sm" variant="secondary" pendingText="Closing…">
        Close enquiry
      </SubmitButton>
    </form>
  );
}
