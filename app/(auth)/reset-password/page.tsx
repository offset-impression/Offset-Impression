import type { Metadata } from "next";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <>
      <h1 className="text-title font-semibold">Choose a new password</h1>
      <p className="mt-2 text-graphite">You opened a reset link from your email. Set your new password below.</p>
      <ResetForm />
    </>
  );
}
