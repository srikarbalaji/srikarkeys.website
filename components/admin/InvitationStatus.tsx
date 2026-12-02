import { Badge } from "@/components/ui/Badge";
import { invitationStatusLabels } from "@/lib/admin/messages";
import type { InvitationEffectiveStatus } from "@/lib/invitations/store";

const tones: Record<
  InvitationEffectiveStatus,
  "orange" | "leaf" | "outline" | "sun" | "peach"
> = {
  pending: "orange",
  accepted: "leaf",
  expired: "outline",
  revoked: "outline",
  superseded: "outline",
};

export function InvitationStatusBadge({
  status,
}: {
  status: InvitationEffectiveStatus;
}) {
  return (
    <Badge tone={tones[status] ?? "outline"}>
      {invitationStatusLabels[status] ?? status}
    </Badge>
  );
}
