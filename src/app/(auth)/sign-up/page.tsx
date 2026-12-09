import type { Metadata } from "next";

import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function SignUpPage() {
  return (
    <>
      <h1 className="text-title font-semibold">Create an account</h1>
      <p className="mt-2 text-graphite">
        Request quotations, approve artwork and follow your orders online.
      </p>
      <SignUpForm />
    </>
  );
}
