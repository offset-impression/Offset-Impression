import type { Metadata } from "next";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-title font-semibold">Create an account</h1>
      <p className="mt-2 text-graphite">Follow your quotations, orders and invoices online. It takes a minute.</p>
      <RegisterForm />
    </>
  );
}
