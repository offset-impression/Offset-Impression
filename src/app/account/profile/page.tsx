import type { Metadata } from "next";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { updateAccountDetails } from "@/features/accounts/actions";
import { AccountForm } from "@/features/accounts/components/account-form";
import { PasswordForm, ProfileForm } from "@/features/accounts/components/profile-forms";
import { requireAccount } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <>
      <PageTitle title="Profile" />
      <Suspense fallback={<Loading />}>
        <Profile />
      </Suspense>
    </>
  );
}

async function Profile() {
  const viewer = await requireAccount("/account/profile");
  const supabase = await createClient();
  const [{ data: profile }, { data: account }, { data: members }] = await Promise.all([
    supabase.from("profiles").select("full_name, phone").eq("id", viewer.userId).single(),
    supabase
      .from("customer_accounts")
      .select("account_type, display_name, legal_name, tax_registration_no, billing_email, phone")
      .eq("id", viewer.account.id)
      .single(),
    supabase.from("customer_members").select("user_id, role").eq("account_id", viewer.account.id),
  ]);
  const isOwner = viewer.account.role === "owner";

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="mb-5 font-semibold">Your details</h2>
        <ProfileForm
          fullName={profile?.full_name ?? ""}
          phone={profile?.phone ?? ""}
          email={viewer.email}
        />
      </Card>
      <Card>
        <h2 className="mb-5 font-semibold">Change password</h2>
        <PasswordForm />
      </Card>
      {account && (
        <Card>
          <h2 className="font-semibold">Account: {account.display_name}</h2>
          <p className="mt-1 mb-5 text-sm text-graphite">
            {account.account_type === "business" ? "Business account" : "Personal account"} · your
            role: {viewer.account.role}
            {members && members.length > 1 && ` · ${members.length} people`}
          </p>
          {isOwner ? (
            <AccountForm
              action={updateAccountDetails}
              fixedType={account.account_type}
              initial={{
                displayName: account.display_name,
                legalName: account.legal_name,
                taxRegistrationNo: account.tax_registration_no,
                billingEmail: account.billing_email,
                phone: account.phone,
              }}
              submitLabel="Save account details"
            />
          ) : (
            <p className="text-sm text-graphite">
              Only the account owner can change these details.
            </p>
          )}
          {account.account_type === "business" && (
            <p className="mt-5 text-sm text-graphite">
              To add or remove colleagues, contact us and we will update the account.
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
