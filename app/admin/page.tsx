import { Suspense } from "react";
import { requireStaff } from "@/lib/auth/session";
import { LoadingBlock } from "@/components/app/area-shell";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <AdminOverview searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminOverview({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const user = await requireStaff();
  const params = await searchParams;
  return (
    <div className="max-w-3xl space-y-6">
      {params.denied && <Notice tone="warn">You do not have access to that section. Ask the owner if you need it.</Notice>}
      <h1 className="text-headline font-semibold">Hello{user.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}.</h1>
      <div>
        <p className="text-sm text-graphite">Your access</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {user.permissions.map((p) => (
            <Badge key={p}>{p}</Badge>
          ))}
        </div>
      </div>
      <Notice tone="info" title="Under construction (Phase 5)">
        The staff dashboard (Overview, Customers, Enquiries, Quotations, Orders, Finance, Products, Settings) is built in Phase 5.
      </Notice>
    </div>
  );
}
