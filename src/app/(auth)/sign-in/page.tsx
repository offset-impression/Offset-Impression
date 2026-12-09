import type { Metadata } from "next";
import { Suspense } from "react";

import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <>
      <h1 className="text-title font-semibold">Sign in</h1>
      <p className="mt-2 text-graphite">Welcome back. Use the email you signed up with.</p>
      <Suspense>
        <SignInForm searchParams={searchParams} />
      </Suspense>
    </>
  );
}
