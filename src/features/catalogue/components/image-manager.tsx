"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";

import { Notice } from "@/components/ui/notice";
import { safeFileName } from "@/features/quote-requests/schemas";
import { createClient } from "@/lib/supabase/client";

import { addProductImages, changeProductImage } from "../actions";
import { IMAGE_TYPES, MAX_IMAGES, MAX_IMAGE_BYTES } from "../schemas";

/**
 * Product pictures. Files go straight from the admin's browser to the public "catalogue"
 * bucket (only admins may upload there), then the paths are saved on the product.
 */
export function ImageManager({
  productId,
  images,
}: {
  productId: string;
  images: { path: string; url: string }[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const room = MAX_IMAGES - images.length;

  const upload = (files: File[]) =>
    start(async () => {
      setMessage(null);
      if (files.length > room) {
        setMessage({
          ok: false,
          text: `You can add ${room} more picture${room === 1 ? "" : "s"}.`,
        });
        return;
      }
      const bad = files.find(
        (f) => !(IMAGE_TYPES as readonly string[]).includes(f.type) || f.size > MAX_IMAGE_BYTES,
      );
      if (bad) {
        setMessage({
          ok: false,
          text: `"${bad.name}" is not a JPEG, PNG or WebP picture under 5 MB.`,
        });
        return;
      }
      const storage = createClient().storage.from("catalogue");
      const paths: string[] = [];
      for (const file of files) {
        const path = `${productId}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(file.name)}`;
        const { error } = await storage.upload(path, file, {
          contentType: file.type,
          cacheControl: "31536000",
        });
        if (error) {
          if (paths.length) await storage.remove(paths);
          setMessage({
            ok: false,
            text: `"${file.name}" could not be uploaded. Please try again.`,
          });
          return;
        }
        paths.push(path);
      }
      const r = await addProductImages(productId, paths);
      setMessage(
        r.ok
          ? { ok: true, text: "Pictures added." }
          : { ok: false, text: r.message ?? "Could not save." },
      );
      if (input.current) input.current.value = "";
    });

  return (
    <div>
      {images.length ? (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((img, i) => (
            <li key={img.path} className="overflow-hidden rounded-md border border-rule bg-card">
              <div className="relative aspect-[4/3] bg-paper-2">
                <Image src={img.url} alt="" fill sizes="240px" className="object-cover" />
                {i === 0 && (
                  <span className="absolute top-2 left-2 rounded-full bg-ink px-2 py-0.5 text-xs text-paper">
                    Main
                  </span>
                )}
              </div>
              <div className="flex justify-between gap-2 p-2 text-xs">
                {i > 0 ? (
                  <form action={changeProductImage}>
                    <input type="hidden" name="productId" value={productId} />
                    <input type="hidden" name="path" value={img.path} />
                    <input type="hidden" name="op" value="main" />
                    <button className="text-copper hover:underline">Make main</button>
                  </form>
                ) : (
                  <span />
                )}
                <form action={changeProductImage}>
                  <input type="hidden" name="productId" value={productId} />
                  <input type="hidden" name="path" value={img.path} />
                  <input type="hidden" name="op" value="remove" />
                  <button
                    className="text-danger hover:underline"
                    aria-label={`Remove picture ${i + 1}`}
                  >
                    Remove
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-graphite">
          No pictures yet. The website shows a clearly labelled photo placeholder until real photos
          are added.
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label
          className={`cursor-pointer rounded-full border border-ink/80 px-4 py-2 text-sm font-medium hover:bg-ink hover:text-paper ${busy || room <= 0 ? "pointer-events-none opacity-50" : ""}`}
        >
          {busy ? "Uploading…" : "Add pictures"}
          <input
            ref={input}
            type="file"
            accept={IMAGE_TYPES.join(",")}
            multiple
            className="sr-only"
            disabled={busy || room <= 0}
            onChange={(e) => upload(Array.from(e.target.files ?? []))}
          />
        </label>
        <span className="text-xs text-graphite">
          JPEG, PNG or WebP, up to 5 MB each, {MAX_IMAGES} at most. Use only real photos of your own
          work.
        </span>
      </div>
      {message && (
        <Notice tone={message.ok ? "ok" : "danger"} className="mt-4">
          {message.text}
        </Notice>
      )}
    </div>
  );
}
