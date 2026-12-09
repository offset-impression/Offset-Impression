import { Badge } from "@/components/ui/badge";

import { JOB_STATUS, QC_RESULT, type JobStatus } from "../schemas";

export function JobStatusBadge({ status }: { status: string }) {
  const s = JOB_STATUS[status as JobStatus];
  return <Badge tone={s?.tone ?? "neutral"}>{s?.label ?? status}</Badge>;
}

export function QcBadge({ result }: { result: string }) {
  const r = QC_RESULT[result];
  return <Badge tone={r?.tone ?? "neutral"}>{r?.label ?? result}</Badge>;
}
