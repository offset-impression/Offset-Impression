"use client";

import { useState, useTransition } from "react";

import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";

import { saveEnquiryForm } from "../actions";
import {
  FIELD_TYPES,
  FIELD_TYPE_LABELS,
  MAX_FIELDS,
  UNITS,
  describeDefinitionError,
  formDefinitionSchema,
  keyFromLabel,
  type FieldType,
  type FormDefinition,
  type FormField,
} from "../form-definition";
import { EnquiryFields } from "./enquiry-fields";

/** Editable copy of a question: options are edited as text, one per line. */
type Draft = {
  uid: string;
  key: string;
  keyLocked: boolean; // saved keys never change, so old enquiries still match
  label: string;
  help: string;
  type: FieldType;
  required: boolean;
  options: string;
  units: string[];
  depth: boolean;
  min: string;
  max: string;
  maxLength: string;
};

let counter = 0;
const uid = () => `q${++counter}`;

function toDraft(f: FormField): Draft {
  return {
    uid: uid(),
    key: f.key,
    keyLocked: true,
    label: f.label,
    help: f.help ?? "",
    type: f.type,
    required: Boolean(f.required),
    options: "options" in f ? f.options.join("\n") : "",
    units: f.type === "dimensions" ? [...f.unit_options] : ["mm"],
    depth: f.type === "dimensions" ? Boolean(f.depth) : false,
    min: f.type === "number" && f.min !== undefined ? String(f.min) : "",
    max: f.type === "number" && f.max !== undefined ? String(f.max) : "",
    maxLength:
      (f.type === "text" || f.type === "textarea") && f.max_length ? String(f.max_length) : "",
  };
}

function toField(d: Draft): Record<string, unknown> {
  const out: Record<string, unknown> = { key: d.key, label: d.label.trim(), type: d.type };
  if (d.help.trim()) out.help = d.help.trim();
  if (d.required) out.required = true;
  const num = (s: string) => (s.trim() === "" ? undefined : Number(s));
  switch (d.type) {
    case "select":
    case "multiselect":
      out.options = d.options
        .split("\n")
        .map((o) => o.trim())
        .filter(Boolean);
      break;
    case "dimensions":
      out.unit_options = UNITS.filter((u) => d.units.includes(u));
      if (d.depth) out.depth = true;
      break;
    case "number":
      if (num(d.min) !== undefined) out.min = num(d.min);
      if (num(d.max) !== undefined) out.max = num(d.max);
      break;
    case "text":
    case "textarea":
      if (num(d.maxLength) !== undefined) out.max_length = num(d.maxLength);
      break;
  }
  return out;
}

export function FormBuilder({
  productId,
  initial,
}: {
  productId: string;
  initial: FormDefinition;
}) {
  const [drafts, setDrafts] = useState<Draft[]>(() => initial.map(toDraft));
  const [open, setOpen] = useState<string | null>(null);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [saving, startSaving] = useTransition();

  const raw = drafts.map(toField);
  const check = formDefinitionSchema.safeParse(raw);
  const problem = check.success ? null : describeDefinitionError(check.error);

  const update = (id: string, patch: Partial<Draft>) => {
    setResult(null);
    setDrafts((all) =>
      all.map((d) => {
        if (d.uid !== id) return d;
        const next = { ...d, ...patch };
        if (patch.label !== undefined && !d.keyLocked) {
          next.key = keyFromLabel(
            patch.label,
            all.filter((o) => o.uid !== id).map((o) => o.key),
          );
        }
        return next;
      }),
    );
  };

  const add = () => {
    const d: Draft = {
      ...toDraft({ key: "x", label: "", type: "text" }),
      keyLocked: false,
      key: keyFromLabel(
        "question",
        drafts.map((x) => x.key),
      ),
    };
    setDrafts((all) => [...all, d]);
    setOpen(d.uid);
    setResult(null);
  };

  const move = (index: number, by: -1 | 1) => {
    setResult(null);
    setDrafts((all) => {
      const next = [...all];
      const [item] = next.splice(index, 1);
      next.splice(index + by, 0, item);
      return next;
    });
  };

  const remove = (id: string) => {
    setResult(null);
    setDrafts((all) => all.filter((d) => d.uid !== id));
  };

  const save = () =>
    startSaving(async () => {
      const r = await saveEnquiryForm(productId, raw);
      setResult({ ok: Boolean(r.ok), message: r.message ?? "" });
      if (r.ok) setDrafts((all) => all.map((d) => ({ ...d, keyLocked: true })));
    });

  return (
    <div className="grid gap-8 xl:grid-cols-2">
      <section aria-labelledby="questions-heading">
        <h2 id="questions-heading" className="mb-4 font-semibold">
          Questions ({drafts.length})
        </h2>
        <ol className="space-y-3">
          {drafts.map((d, i) => (
            <li key={d.uid} className="rounded-md border border-rule bg-card">
              <div className="flex flex-wrap items-center gap-2 p-3">
                <button
                  type="button"
                  onClick={() => setOpen(open === d.uid ? null : d.uid)}
                  aria-expanded={open === d.uid}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="block truncate font-medium">
                    {i + 1}. {d.label.trim() || "Untitled question"}
                    {d.required && <span className="text-copper"> *</span>}
                  </span>
                  <span className="text-xs text-graphite">{FIELD_TYPE_LABELS[d.type]}</span>
                </button>
                <div className="flex gap-1">
                  <IconButton
                    label={`Move question ${i + 1} up`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    ↑
                  </IconButton>
                  <IconButton
                    label={`Move question ${i + 1} down`}
                    disabled={i === drafts.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </IconButton>
                  <IconButton label={`Remove question ${i + 1}`} onClick={() => remove(d.uid)}>
                    ✕
                  </IconButton>
                </div>
              </div>
              {open === d.uid && <Editor draft={d} onChange={(p) => update(d.uid, p)} />}
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={add}
            disabled={drafts.length >= MAX_FIELDS}
            className="rounded-full border border-ink/80 px-4 py-2 text-sm font-medium hover:bg-ink hover:text-paper disabled:opacity-50"
          >
            + Add a question
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving || Boolean(problem)}
            className="rounded-full bg-copper px-5 py-2 text-sm font-medium text-on-copper hover:bg-copper-dark disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save form"}
          </button>
        </div>
        <div className="mt-4 space-y-3" aria-live="polite">
          {problem && <Notice tone="warn">{problem}</Notice>}
          {result && <Notice tone={result.ok ? "ok" : "danger"}>{result.message}</Notice>}
        </div>
      </section>

      <section aria-labelledby="preview-heading">
        <h2 id="preview-heading" className="mb-4 font-semibold">
          Preview — what customers see
        </h2>
        <div className="rounded-md border border-dashed border-rule bg-paper-2/50 p-5" inert>
          {check.success ? (
            <EnquiryFields definition={check.data} idPrefix="preview" />
          ) : (
            <p className="text-sm text-graphite">Fix the problem on the left to see the preview.</p>
          )}
        </div>
        <p className="mt-3 text-xs text-graphite">
          Every enquiry also has its own boxes for notes, the date needed, a delivery address and
          (when artwork is needed) files, so you do not need questions for those. Do add a quantity
          question.
        </p>
      </section>
    </div>
  );
}

function IconButton({
  label,
  children,
  ...props
}: { label: string; children: React.ReactNode } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-8 place-items-center rounded-full border border-rule text-sm hover:border-ink disabled:opacity-40"
      {...props}
    >
      {children}
    </button>
  );
}

function Editor({
  draft: d,
  onChange,
}: {
  draft: Draft;
  onChange: (patch: Partial<Draft>) => void;
}) {
  const id = (name: string) => `${d.uid}-${name}`;
  return (
    <div className="grid gap-4 border-t border-rule p-4 sm:grid-cols-2">
      <Field label="Question" htmlFor={id("label")} className="sm:col-span-2">
        <Input
          id={id("label")}
          value={d.label}
          onChange={(e) => onChange({ label: e.target.value })}
          autoFocus
        />
      </Field>
      <Field label="Type of answer" htmlFor={id("type")}>
        <Select
          id={id("type")}
          value={d.type}
          onChange={(e) => onChange({ type: e.target.value as FieldType })}
        >
          {FIELD_TYPES.map((t) => (
            <option key={t} value={t}>
              {FIELD_TYPE_LABELS[t]}
            </option>
          ))}
        </Select>
      </Field>
      <label className="flex items-center gap-2 self-end pb-3 text-sm">
        <input
          type="checkbox"
          checked={d.required}
          onChange={(e) => onChange({ required: e.target.checked })}
          className="size-4 accent-copper"
        />
        Customers must answer
      </label>
      <Field label="Help text" htmlFor={id("help")} optional className="sm:col-span-2">
        <Input
          id={id("help")}
          value={d.help}
          onChange={(e) => onChange({ help: e.target.value })}
        />
      </Field>

      {(d.type === "select" || d.type === "multiselect") && (
        <Field label="Options (one per line)" htmlFor={id("options")} className="sm:col-span-2">
          <Textarea
            id={id("options")}
            value={d.options}
            onChange={(e) => onChange({ options: e.target.value })}
          />
        </Field>
      )}
      {d.type === "number" && (
        <>
          <Field label="Lowest allowed" htmlFor={id("min")} optional>
            <Input
              id={id("min")}
              type="number"
              value={d.min}
              onChange={(e) => onChange({ min: e.target.value })}
            />
          </Field>
          <Field label="Highest allowed" htmlFor={id("max")} optional>
            <Input
              id={id("max")}
              type="number"
              value={d.max}
              onChange={(e) => onChange({ max: e.target.value })}
            />
          </Field>
        </>
      )}
      {(d.type === "text" || d.type === "textarea") && (
        <Field label="Longest answer (characters)" htmlFor={id("maxLength")} optional>
          <Input
            id={id("maxLength")}
            type="number"
            value={d.maxLength}
            onChange={(e) => onChange({ maxLength: e.target.value })}
          />
        </Field>
      )}
      {d.type === "dimensions" && (
        <fieldset className="sm:col-span-2">
          <legend className="text-sm font-medium">Units customers can choose</legend>
          <div className="mt-2 flex flex-wrap gap-3">
            {UNITS.map((u) => (
              <label key={u} className="flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  checked={d.units.includes(u)}
                  onChange={(e) =>
                    onChange({
                      units: e.target.checked ? [...d.units, u] : d.units.filter((x) => x !== u),
                    })
                  }
                  className="accent-copper"
                />
                {u}
              </label>
            ))}
            <label className="ml-4 flex items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                checked={d.depth}
                onChange={(e) => onChange({ depth: e.target.checked })}
                className="accent-copper"
              />
              Also ask for depth (boxes)
            </label>
          </div>
        </fieldset>
      )}
      <p className="text-xs text-graphite sm:col-span-2">
        Saved as <code className="font-mono">{d.key}</code>
        {d.keyLocked && " (fixed once saved, so earlier enquiries still match)"}
      </p>
    </div>
  );
}
