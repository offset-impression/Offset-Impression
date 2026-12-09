"use client";

import type { ComponentProps } from "react";

/** A submit button that asks "Are you sure?" first, for actions that cannot be undone. */
export function ConfirmButton({
  confirm,
  ...props
}: ComponentProps<"button"> & { confirm: string }) {
  return (
    <button
      type="submit"
      {...props}
      onClick={(e) => {
        if (!window.confirm(confirm)) e.preventDefault();
      }}
    />
  );
}
