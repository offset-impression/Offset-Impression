"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

import { submitQuoteRequest } from "../actions";
import {
  ARTWORK_EXTENSIONS,
  COUNTRIES,
  LEAD_SOURCES,
  FILES_BUCKET,
  MAX_FILE_BYTES,
  MAX_FILES,
  errorKey,
  fileExtension,
  quoteRequestSchema,
  safeFileName,
  specFieldsFor,
  stepOfField,
} from "../schemas";
import { Turnstile } from "@/components/site/turnstile";

export type RequestTypeOption = { value: string; label: string };

type Step = 1 | 2 | 3;
type Errors = Record<string, string | undefined>;

const STEP_TITLES: Record<Step, string> = {
  1: "What do you need?",
  2: "Details",
  3: "Your details",
};

export function QuoteForm({
  options,
  initialType,
  product,
  initialNotes = "",
  turnstileSiteKey,
}: {
  options: RequestTypeOption[];
  initialType: string | null;
  product: { slug: string; name: string } | null;
  /** Text to start the notes with, for example a box from the 3D studio. */
  initialNotes?: string;
  turnstileSiteKey: string | null;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(initialType ? 2 : 1);
  const [type, setType] = useState<string | null>(initialType);
  const [specs, setSpecs] = useState<Record<string, string>>({});
  const [values, setValues] = useState<Record<string, string>>({
    country: "PK",
    notes: initialNotes,
  });
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  const startedAt = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const fields = useMemo(() => (type ? specFieldsFor(type) : []), [type]);
  const set = (name: string) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [name]: e.target.value }));
  const setSpec = (name: string, value: string) => setSpecs((s) => ({ ...s, [name]: value }));

  function payload() {
    return {
      requestType: type ?? "",
      productSlug: product?.slug ?? "",
      specs,
      quantity: values.quantity ?? "",
      requiredBy: values.requiredBy ?? "",
      deliveryCity: values.deliveryCity ?? "",
      notes: values.notes ?? "",
      contactName: values.contactName ?? "",
      companyName: values.companyName ?? "",
      phone: values.phone ?? "",
      email: values.email ?? "",
      city: values.city ?? "",
      country: values.country ?? "PK",
      leadSource: values.leadSource ?? "",
      files: files.map((f) => ({ name: f.name, size: f.size })),
    };
  }

  /** Validate with the same rules as the server; show only the errors for steps up to `upTo`. */
  function validate(upTo: Step): boolean {
    const result = quoteRequestSchema.safeParse(payload());
    const next: Errors = {};
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = errorKey(issue.path);
        if (stepOfField(key) <= upTo) next[key] ??= issue.message;
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goTo(s: Step) {
    setStep(s);
    setMessage(null);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  function next() {
    if (validate(step)) goTo((step + 1) as Step);
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    const added: File[] = [];
    let problem: string | null = null;
    for (const f of Array.from(list)) {
      if (!ARTWORK_EXTENSIONS.includes(fileExtension(f.name)))
        problem = `“${f.name}” is not an accepted file type.`;
      else if (f.size > MAX_FILE_BYTES) problem = `“${f.name}” is larger than 25 MB.`;
      else added.push(f);
    }
    const combined = [...files, ...added].slice(0, MAX_FILES);
    if (files.length + added.length > MAX_FILES)
      problem = `You can attach up to ${MAX_FILES} files.`;
    setFiles(combined);
    setErrors((e) => ({ ...e, files: problem ?? undefined }));
  }

  function submit() {
    if (!validate(3)) return;
    setMessage(null);
    startTransition(async () => {
      setStatus("Sending your request…");
      const result = await submitQuoteRequest({
        ...payload(),
        website: values.website,
        startedAt: startedAt.current,
        turnstileToken,
      });
      if (!result.ok) {
        setStatus(null);
        if (result.fieldErrors) {
          setErrors(result.fieldErrors);
          const first = Object.keys(result.fieldErrors)[0];
          if (first) goTo(stepOfField(first));
        }
        setMessage(result.error);
        return;
      }

      let filesNote = "";
      if (files.length > 0 && result.id) {
        setStatus("Uploading your files…");
        const storage = createClient().storage.from(FILES_BUCKET);
        const uploads = await Promise.all(
          files.map((file) =>
            storage.upload(
              `${result.id}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(file.name)}`,
              file,
              {
                upsert: false,
                contentType: file.type || "application/octet-stream",
              },
            ),
          ),
        );
        if (uploads.some((u) => u.error)) filesNote = "&files=partial";
      }
      router.push(`/quote/thank-you?ref=${encodeURIComponent(result.requestNumber)}${filesNote}`);
    });
  }

  const typeLabel = options.find((o) => o.value === type)?.label;

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
      {/* Progress */}
      <aside className="lg:col-span-4">
        <ol className="flex gap-2 lg:flex-col lg:gap-0 lg:border-l lg:border-rule">
          {([1, 2, 3] as Step[]).map((s) => (
            <li key={s} className="flex-1 lg:flex-none">
              <button
                type="button"
                disabled={s > step || pending}
                onClick={() => goTo(s)}
                aria-current={s === step ? "step" : undefined}
                className={cn(
                  "w-full border-t-2 pt-3 text-left text-sm transition-colors lg:-ml-px lg:border-t-0 lg:border-l-2 lg:py-3 lg:pt-3 lg:pl-5",
                  s === step
                    ? "border-copper text-ink"
                    : s < step
                      ? "border-ink text-ink hover:text-copper"
                      : "border-rule text-muted",
                )}
              >
                <span className="block font-mono text-xs">0{s}</span>
                <span className="font-medium">{STEP_TITLES[s]}</span>
              </button>
            </li>
          ))}
        </ol>
        {(typeLabel || product) && (
          <div className="mt-8 hidden rounded-sm border border-rule bg-card p-5 text-sm lg:block">
            <p className="font-mono text-xs text-graphite uppercase">Your request</p>
            {product && <p className="mt-2 font-medium">{product.name}</p>}
            {typeLabel && (
              <p className={product ? "text-graphite" : "mt-2 font-medium"}>{typeLabel}</p>
            )}
            {values.quantity && <p className="text-graphite">Quantity: {values.quantity}</p>}
          </div>
        )}
        <p className="mt-8 hidden text-sm leading-relaxed text-graphite lg:block">
          Not sure about a detail? Leave it blank or write &ldquo;not sure&rdquo;. We will ask
          before quoting.
        </p>
      </aside>

      {/* Form */}
      <form
        className="lg:col-span-8"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (step < 3) next();
          else submit();
        }}
      >
        <h2 ref={headingRef} tabIndex={-1} className="text-title font-semibold outline-none">
          <span className="sr-only">Step {step} of 3: </span>
          {STEP_TITLES[step]}
        </h2>

        {message && (
          <Notice tone="danger" className="mt-6">
            {message}
          </Notice>
        )}

        {/* Honeypot: hidden from people, tempting for bots */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label htmlFor="website">Website</label>
          <input
            id="website"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={values.website ?? ""}
            onChange={set("website")}
          />
        </div>

        {step === 1 && (
          <fieldset className="mt-8">
            <legend className="sr-only">What do you need?</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {options.map((o) => (
                <label
                  key={o.value}
                  className={cn(
                    "flex cursor-pointer flex-col rounded-md border bg-card p-5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-copper",
                    type === o.value
                      ? "border-copper bg-copper-soft/40"
                      : "border-rule hover:border-graphite/50",
                  )}
                >
                  <input
                    type="radio"
                    name="requestType"
                    value={o.value}
                    className="sr-only"
                    checked={type === o.value}
                    onChange={() => {
                      setType(o.value);
                      setSpecs({});
                      setErrors({});
                    }}
                  />
                  <span className="font-semibold">{o.label}</span>
                </label>
              ))}
            </div>
            {errors.requestType && (
              <p role="alert" className="mt-3 text-sm text-danger">
                {errors.requestType}
              </p>
            )}
          </fieldset>
        )}

        {step === 2 && type && (
          <div className="mt-8 space-y-6">
            {product && (
              <p className="text-sm text-graphite">
                For: <span className="font-medium text-ink">{product.name}</span>
              </p>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Quantity"
                htmlFor="quantity"
                hint="Approximate is fine."
                error={errors.quantity}
              >
                <Input
                  id="quantity"
                  inputMode="numeric"
                  placeholder="e.g. 5,000"
                  value={values.quantity ?? ""}
                  onChange={set("quantity")}
                  aria-invalid={Boolean(errors.quantity)}
                  aria-describedby={errors.quantity ? "quantity-error" : "quantity-hint"}
                />
              </Field>
              {fields.map((f) => {
                const id = `spec_${f.name}`;
                const err = errors[id];
                if (f.kind === "choice") {
                  return (
                    <Field key={id} label={f.label} htmlFor={id} optional error={err}>
                      <Select
                        id={id}
                        value={specs[f.name] ?? ""}
                        onChange={(e) => setSpec(f.name, e.target.value)}
                        aria-invalid={Boolean(err)}
                      >
                        <option value="">Choose…</option>
                        {f.options!.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  );
                }
                if (f.kind === "longtext") {
                  return (
                    <Field
                      key={id}
                      label={f.label}
                      htmlFor={id}
                      error={err}
                      className="sm:col-span-2"
                    >
                      <Textarea
                        id={id}
                        placeholder={f.placeholder}
                        value={specs[f.name] ?? ""}
                        onChange={(e) => setSpec(f.name, e.target.value)}
                        aria-invalid={Boolean(err)}
                        aria-describedby={err ? `${id}-error` : undefined}
                      />
                    </Field>
                  );
                }
                return (
                  <Field key={id} label={f.label} htmlFor={id} optional hint={f.hint} error={err}>
                    <Input
                      id={id}
                      placeholder={f.placeholder}
                      value={specs[f.name] ?? ""}
                      onChange={(e) => setSpec(f.name, e.target.value)}
                      aria-invalid={Boolean(err)}
                    />
                  </Field>
                );
              })}
              <Field label="Needed by" htmlFor="requiredBy" optional error={errors.requiredBy}>
                <Input
                  id="requiredBy"
                  type="date"
                  onFocus={(e) => {
                    e.currentTarget.min = new Date().toISOString().slice(0, 10);
                  }}
                  value={values.requiredBy ?? ""}
                  onChange={set("requiredBy")}
                  aria-invalid={Boolean(errors.requiredBy)}
                />
              </Field>
              <Field
                label="Delivery city"
                htmlFor="deliveryCity"
                optional
                error={errors.deliveryCity}
              >
                <Input
                  id="deliveryCity"
                  placeholder="e.g. Karachi, Dubai or New York"
                  value={values.deliveryCity ?? ""}
                  onChange={set("deliveryCity")}
                />
              </Field>
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-medium" id="files-label">
                Artwork or reference <span className="font-normal text-muted">(optional)</span>
              </p>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-graphite/40 bg-card px-6 py-8 text-center transition-colors hover:border-copper has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-copper">
                <span className="font-medium">Choose files</span>
                <span className="mt-1 text-sm text-graphite">
                  PDF, AI, EPS, CDR, PSD, SVG, PNG, JPG, TIFF or ZIP · up to {MAX_FILES} files · 25
                  MB each
                </span>
                <input
                  type="file"
                  multiple
                  className="sr-only"
                  aria-labelledby="files-label"
                  accept={ARTWORK_EXTENSIONS.map((e) => `.${e}`).join(",")}
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
              {files.length > 0 && (
                <ul className="mt-3 divide-y divide-rule rounded-md border border-rule bg-card">
                  {files.map((f, i) => (
                    <li
                      key={`${f.name}-${i}`}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                    >
                      <span className="truncate">
                        {f.name}{" "}
                        <span className="text-muted">· {(f.size / 1024 / 1024).toFixed(1)} MB</span>
                      </span>
                      <button
                        type="button"
                        className="text-graphite hover:text-danger"
                        onClick={() => setFiles(files.filter((_, j) => j !== i))}
                      >
                        Remove<span className="sr-only"> {f.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {errors.files && (
                <p role="alert" className="text-sm text-danger">
                  {errors.files}
                </p>
              )}
            </div>

            <Field label="Anything else?" htmlFor="notes" optional error={errors.notes}>
              <Textarea
                id="notes"
                placeholder="Colours, references, special requirements…"
                value={values.notes ?? ""}
                onChange={set("notes")}
              />
            </Field>
          </div>
        )}

        {step === 3 && (
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <Field label="Your name" htmlFor="contactName" error={errors.contactName}>
              <Input
                id="contactName"
                autoComplete="name"
                value={values.contactName ?? ""}
                onChange={set("contactName")}
                aria-invalid={Boolean(errors.contactName)}
                aria-describedby={errors.contactName ? "contactName-error" : undefined}
              />
            </Field>
            <Field label="Company" htmlFor="companyName" optional error={errors.companyName}>
              <Input
                id="companyName"
                autoComplete="organization"
                value={values.companyName ?? ""}
                onChange={set("companyName")}
              />
            </Field>
            <Field label="Phone or WhatsApp" htmlFor="phone" error={errors.phone}>
              <Input
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder={
                  (values.country ?? "PK") === "PK" ? "03XX XXXXXXX" : "+ country code and number"
                }
                value={values.phone ?? ""}
                onChange={set("phone")}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "phone-error" : undefined}
              />
            </Field>
            <Field
              label="Email"
              htmlFor="email"
              optional
              hint="We'll email you a copy of your request."
              error={errors.email}
            >
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={values.email ?? ""}
                onChange={set("email")}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : "email-hint"}
              />
            </Field>
            <Field label="City" htmlFor="city" optional error={errors.city}>
              <Input
                id="city"
                autoComplete="address-level2"
                placeholder="e.g. Karachi"
                value={values.city ?? ""}
                onChange={set("city")}
              />
            </Field>
            <Field label="Country" htmlFor="country">
              <Select
                id="country"
                autoComplete="country"
                value={values.country ?? "PK"}
                onChange={set("country")}
              >
                {COUNTRIES.map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="How did you hear about us?"
              htmlFor="leadSource"
              optional
              className="sm:col-span-2"
            >
              <Select id="leadSource" value={values.leadSource ?? ""} onChange={set("leadSource")}>
                <option value="">Choose one</option>
                {LEAD_SOURCES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            {turnstileSiteKey && (
              <div className="sm:col-span-2">
                <Turnstile siteKey={turnstileSiteKey} onToken={setTurnstileToken} />
              </div>
            )}
            <p className="text-xs leading-relaxed text-muted sm:col-span-2">
              We use your details only to respond to this request. See our{" "}
              <a href="/privacy" className="underline">
                privacy policy
              </a>
              .
            </p>
          </div>
        )}

        <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-rule pt-6">
          {step > 1 && (
            <Button variant="ghost" onClick={() => goTo((step - 1) as Step)} disabled={pending}>
              ← Back
            </Button>
          )}
          <Button
            type="submit"
            size="lg"
            className="ml-auto"
            disabled={pending || (step === 3 && Boolean(turnstileSiteKey) && !turnstileToken)}
          >
            {pending ? (status ?? "Sending…") : step < 3 ? "Continue" : "Send request"}
          </Button>
        </div>
        <p aria-live="polite" className="sr-only">
          {status}
        </p>
      </form>
    </div>
  );
}
