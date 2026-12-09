import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <h1 className="text-title font-semibold">Log in</h1>
      <p className="mt-2 text-graphite">Welcome back. Use the email you registered with.</p>
      <Suspense>
        <LoginForm searchParams={searchParams} />
      </Suspense>
    </>
  );
}
