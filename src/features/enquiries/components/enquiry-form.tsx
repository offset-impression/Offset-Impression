"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";

import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { Button } from "@/components/ui/button";
import { EnquiryFields } from "@/features/catalogue/components/enquiry-fields";
import type { FormDefinition } from "@/features/catalogue/form-definition";

import { submitCustomRequest, submitProductEnquiry } from "../actions";
import { uploadEnquiryFiles, type UploadProgress } from "../upload";
import { FilePicker, UploadBar } from "./file-picker";

type Address = { id: string; label: string };

type Props =
  | {
      mode: "product";
      product: { id: string; name: string; definition: FormDefinition; requiresArtwork: boolean };
      addresses: Address[];
    }
  | { mode: "custom"; addresses: Address[] };

const noop = () => () => {};

export function EnquiryForm(props: Props) {
  const router = useRouter();
  const ready = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string>();
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string>();
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [busy, start] = useTransition();
  const askFiles = props.mode === "custom" || props.product.requiresArtwork;
  const e = (name: string) => errors[name];
  const aria = (name: string) => ({
    "aria-invalid": e(name) ? true : undefined,
    "aria-describedby": e(name) ? `${name}-error` : undefined,
  });

  const submit = (form: HTMLFormElement) =>
    start(async () => {
      setMessage(undefined);
      const data = new FormData(form);
      const result =
        props.mode === "product"
          ? await submitProductEnquiry(data)
          : await submitCustomRequest(data);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.message);
        form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
        return;
      }
      setErrors({});
      let note = "";
      if (files.length) {
        const up = await uploadEnquiryFiles(result.enquiryId, files, setProgress);
        if (!up.ok) note = "&files=partial";
      }
      router.push(`/account/enquiries/${result.enquiryId}?sent=1${note}`);
    });

  // Product answers come back keyed "f.<key>"; EnquiryFields wants plain keys.
  const answerErrors = Object.fromEntries(
    Object.entries(errors)
      .filter(([k]) => k.startsWith("f."))
      .map(([k, v]) => [k.slice(2), v]),
  );

  return (
    <form
      noValidate
      className="space-y-8"
      onSubmit={(ev) => {
        ev.preventDefault();
        submit(ev.currentTarget);
      }}
    >
      {message && <Notice tone="danger">{message}</Notice>}

      {props.mode === "product" ? (
        <section className="space-y-4">
          <input type="hidden" name="productId" value={props.product.id} />
          <h2 className="font-semibold">About your {props.product.name}</h2>
          <EnquiryFields definition={props.product.definition} errors={answerErrors} />
        </section>
      ) : (
        <section className="grid gap-5 sm:grid-cols-2">
          <h2 className="font-semibold sm:col-span-2">What do you need?</h2>
          <Field
            label="Short title"
            htmlFor="title"
            error={e("title")}
            hint="e.g. Printed shopping bags for a new store"
          >
            <Input id="title" name="title" maxLength={200} {...aria("title")} />
          </Field>
          <Field label="Quantity" htmlFor="quantity" error={e("quantity")}>
            <Input id="quantity" name="quantity" inputMode="numeric" {...aria("quantity")} />
          </Field>
          <Field
            label="Describe it"
            htmlFor="description"
            error={e("description")}
            hint="Size, material, colours, finishing, packing — whatever you know. We will ask about anything missing."
            className="sm:col-span-2"
          >
            <Textarea
              id="description"
              name="description"
              maxLength={5000}
              className="min-h-40"
              {...aria("description")}
            />
          </Field>
        </section>
      )}

      <section className="grid gap-5 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">Delivery and timing</h2>
        <Field label="Date you need it by" htmlFor="requiredBy" optional error={e("requiredBy")}>
          <Input id="requiredBy" name="requiredBy" type="date" {...aria("requiredBy")} />
        </Field>
        <Field
          label="Deliver to"
          htmlFor="deliveryAddressId"
          optional
          hint={
            props.addresses.length ? undefined : "Add addresses under Addresses in your account."
          }
        >
          <Select
            id="deliveryAddressId"
            name="deliveryAddressId"
            defaultValue={props.addresses[0]?.id ?? ""}
          >
            <option value="">Decide later</option>
            {props.addresses.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Anything else we should know?"
          htmlFor="notes"
          optional
          error={e("notes")}
          className="sm:col-span-2"
        >
          <Textarea id="notes" name="notes" maxLength={5000} {...aria("notes")} />
        </Field>
      </section>

      {askFiles && (
        <section className="space-y-3">
          <h2 className="font-semibold">Artwork and reference files</h2>
          <p className="text-sm text-graphite">
            Optional now: you can add files later from the enquiry page. Files are private to your
            account and our staff.
          </p>
          <FilePicker
            files={files}
            onChange={setFiles}
            error={fileError}
            onError={setFileError}
            disabled={busy}
          />
        </section>
      )}

      {progress && busy && <UploadBar {...progress} />}

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={!ready || busy}>
          {busy ? (progress ? "Uploading…" : "Sending…") : "Send enquiry"}
        </Button>
        <p className="text-xs text-graphite">
          We reply with a quotation. Prices are never final until you accept a quotation.
        </p>
      </div>
    </form>
  );
}
