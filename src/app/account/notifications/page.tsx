import type { Metadata } from "next";
import { Suspense } from "react";

import { Loading, PageTitle } from "@/components/app/shell";
import { NotificationList } from "@/features/notifications/components/list";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <>
      <PageTitle title="Notifications" intro="What changed, newest first. Open one to go to it." />
      <Suspense fallback={<Loading />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  await requireUser();
  return <NotificationList back="/account" />;
}
