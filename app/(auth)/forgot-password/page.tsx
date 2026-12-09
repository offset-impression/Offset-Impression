import type { Metadata } from "next";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-title font-semibold">Reset your password</h1>
      <p className="mt-2 text-graphite">Enter your email and we will send you a link to choose a new password.</p>
      <ForgotForm />
    </>
  );
}
