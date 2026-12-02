import { randomUUID } from "node:crypto";
import { all, one, run, transaction } from "@/lib/db";
import { createInvitationToken, hashInvitationToken } from "./tokens";

/**
 * Invitation storage.
 *
 * Only token hashes are persisted. Every state change writes an
 * invitation_events row, which is the history the Admin Portal displays.
 * Expiry is derived at read time: a pending row past expires_at is expired,
 * so no background job is required and an expired link can never be accepted.
 */

export type InvitationKind = "student" | "teacher" | "parent" | "reset";
export type InvitationStatus =
  | "pending"
  | "accepted"
  | "revoked"
  | "superseded";
export type InvitationEffectiveStatus = InvitationStatus | "expired";
export type DeliveryStatus = "pending" | "sent" | "failed" | "not_configured";

export type InvitationEventName =
  | "created"
  | "link_copied"
  | "email_sent"
  | "email_failed"
  | "resent"
  | "revoked"
  | "superseded"
  | "accepted"
  | "expired";

export type InvitationRecord = {
  id: string;
  userId: string;
  studentId: string | null;
  kind: InvitationKind;
  email: string;
  status: InvitationStatus;
  createdAt: string;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdByUserId: string | null;
  lastSentAt: string | null;
  sendCount: number;
  deliveryStatus: DeliveryStatus;
  deliveryError: string | null;
  note: string | null;
};

type InvitationRow = {
  id: string;
  user_id: string;
  student_id: string | null;
  kind: InvitationKind;
  email: string;
  status: InvitationStatus;
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  created_by_user_id: string | null;
  last_sent_at: string | null;
  send_count: number;
  delivery_status: DeliveryStatus;
  delivery_error: string | null;
  note: string | null;
};

const COLUMNS = `id, user_id, student_id, kind, email, status, created_at, expires_at,
  accepted_at, revoked_at, created_by_user_id, last_sent_at, send_count,
  delivery_status, delivery_error, note`;

/** The same list, qualified for queries that join users/students. */
const JOINED_COLUMNS = `i.id, i.user_id, i.student_id, i.kind, i.email, i.status,
  i.created_at, i.expires_at, i.accepted_at, i.revoked_at, i.created_by_user_id,
  i.last_sent_at, i.send_count, i.delivery_status, i.delivery_error, i.note`;

function map(row: InvitationRow): InvitationRecord {
  return {
    id: row.id,
    userId: row.user_id,
    studentId: row.student_id,
    kind: row.kind,
    email: row.email,
    status: row.status,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    acceptedAt: row.accepted_at,
    revokedAt: row.revoked_at,
    createdByUserId: row.created_by_user_id,
    lastSentAt: row.last_sent_at,
    sendCount: row.send_count,
    deliveryStatus: row.delivery_status,
    deliveryError: row.delivery_error,
    note: row.note,
  };
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Reset links are short-lived; account invitations last a week. */
export function invitationTtlMs(kind: InvitationKind): number {
  return kind === "reset" ? HOUR : 7 * DAY;
}

export function effectiveStatusOf(
  status: InvitationStatus,
  expiresAt: string,
  now = Date.now(),
): InvitationEffectiveStatus {
  if (status !== "pending") return status;
  return new Date(expiresAt).getTime() <= now ? "expired" : "pending";
}

export function effectiveStatus(
  invitation: InvitationRecord,
  now = Date.now(),
): InvitationEffectiveStatus {
  return effectiveStatusOf(invitation.status, invitation.expiresAt, now);
}

export function recordInvitationEvent(entry: {
  invitationId: string;
  event: InvitationEventName;
  actorUserId?: string | null;
  detail?: string | null;
}): void {
  run(
    `INSERT INTO invitation_events (id, invitation_id, event, actor_user_id, detail, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    randomUUID(),
    entry.invitationId,
    entry.event,
    entry.actorUserId ?? null,
    entry.detail ? entry.detail.slice(0, 300) : null,
    new Date().toISOString(),
  );
}

export function createInvitation(input: {
  userId: string;
  kind: InvitationKind;
  email: string;
  studentId?: string | null;
  createdByUserId?: string | null;
  note?: string | null;
}): { invitation: InvitationRecord; token: string } {
  const { token, hash } = createInvitationToken();
  const now = new Date();
  const id = randomUUID();
  const expiresAt = new Date(now.getTime() + invitationTtlMs(input.kind));

  run(
    `INSERT INTO invitations
       (id, user_id, student_id, kind, email, token_hash, status, created_at,
        expires_at, created_by_user_id, send_count, delivery_status, note)
     VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, 0, 'pending', ?)`,
    id,
    input.userId,
    input.studentId ?? null,
    input.kind,
    input.email,
    hash,
    now.toISOString(),
    expiresAt.toISOString(),
    input.createdByUserId ?? null,
    input.note ?? null,
  );

  recordInvitationEvent({
    invitationId: id,
    event: "created",
    actorUserId: input.createdByUserId ?? null,
    detail: `${input.kind} invitation`,
  });

  const invitation = one<InvitationRow>(
    `SELECT ${COLUMNS} FROM invitations WHERE id = ?`,
    id,
  );
  if (!invitation) throw new Error("Invitation was not created.");

  return { invitation: map(invitation), token };
}

/** Marks every still-pending invitation of one kind as superseded. */
export function supersedePendingInvitations(
  userId: string,
  kind: InvitationKind,
  actorUserId?: string | null,
): number {
  const pending = all<{ id: string }>(
    `SELECT id FROM invitations
      WHERE user_id = ? AND kind = ? AND status = 'pending'`,
    userId,
    kind,
  );
  if (pending.length === 0) return 0;

  run(
    `UPDATE invitations SET status = 'superseded'
      WHERE user_id = ? AND kind = ? AND status = 'pending'`,
    userId,
    kind,
  );
  for (const row of pending) {
    recordInvitationEvent({
      invitationId: row.id,
      event: "superseded",
      actorUserId: actorUserId ?? null,
      detail: "A newer invitation replaced this link",
    });
  }
  return pending.length;
}

export function findInvitationById(id: string): InvitationRecord | undefined {
  const row = one<InvitationRow>(
    `SELECT ${COLUMNS} FROM invitations WHERE id = ?`,
    id,
  );
  return row ? map(row) : undefined;
}

export type InvitationLookup = InvitationRecord & {
  userName: string;
  userEmail: string;
  userRole: string;
  userDeactivatedAt: string | null;
};

/** Resolves a raw token to its invitation. The token itself is never stored. */
export function findInvitationByToken(
  token: string,
): InvitationLookup | undefined {
  const row = one<
    InvitationRow & {
      user_name: string;
      user_email: string;
      user_role: string;
      user_deactivated_at: string | null;
    }
  >(
    `SELECT ${JOINED_COLUMNS}, u.full_name AS user_name,
            u.email AS user_email, u.role AS user_role,
            u.deactivated_at AS user_deactivated_at
       FROM invitations i
       JOIN users u ON u.id = i.user_id
      WHERE i.token_hash = ?`,
    hashInvitationToken(token),
  );
  if (!row) return undefined;
  return {
    ...map(row),
    userName: row.user_name,
    userEmail: row.user_email,
    userRole: row.user_role,
    userDeactivatedAt: row.user_deactivated_at,
  };
}

export function listInvitationsForUser(userId: string): InvitationRecord[] {
  return all<InvitationRow>(
    `SELECT ${COLUMNS} FROM invitations
      WHERE user_id = ?
      ORDER BY created_at DESC`,
    userId,
  ).map(map);
}

export type InvitationListRow = InvitationRecord & {
  userName: string;
  userRole: string;
  studentName: string | null;
};

export function listInvitations(limit = 100): InvitationListRow[] {
  return all<InvitationRow & { user_name: string; user_role: string; student_name: string | null }>(
    `SELECT ${JOINED_COLUMNS}, u.full_name AS user_name,
            u.role AS user_role, s.full_name AS student_name
       FROM invitations i
       JOIN users u ON u.id = i.user_id
       LEFT JOIN students s ON s.id = i.student_id
      ORDER BY i.created_at DESC
      LIMIT ?`,
    limit,
  ).map((row) => ({
    ...map(row),
    userName: row.user_name,
    userRole: row.user_role,
    studentName: row.student_name,
  }));
}

export type InvitationEventRow = {
  id: string;
  event: InvitationEventName;
  detail: string | null;
  createdAt: string;
};

export function listInvitationEvents(
  invitationId: string,
): InvitationEventRow[] {
  return all<{ id: string; event: InvitationEventName; detail: string | null; created_at: string }>(
    `SELECT id, event, detail, created_at FROM invitation_events
      WHERE invitation_id = ? ORDER BY created_at`,
    invitationId,
  ).map((row) => ({
    id: row.id,
    event: row.event,
    detail: row.detail,
    createdAt: row.created_at,
  }));
}

export function revokeInvitation(
  invitationId: string,
  actorUserId: string | null,
): boolean {
  const invitation = findInvitationById(invitationId);
  if (!invitation || invitation.status !== "pending") return false;

  run(
    `UPDATE invitations SET status = 'revoked', revoked_at = ?
      WHERE id = ? AND status = 'pending'`,
    new Date().toISOString(),
    invitationId,
  );
  recordInvitationEvent({
    invitationId,
    event: "revoked",
    actorUserId,
    detail: "Revoked by an administrator",
  });
  return true;
}

/**
 * Revokes every pending invitation for an account. Used when an administrator
 * deactivates it, so no outstanding link can reactivate it by accident.
 */
export function revokePendingInvitationsForUser(
  userId: string,
  actorUserId: string | null,
): number {
  const pending = all<{ id: string }>(
    "SELECT id FROM invitations WHERE user_id = ? AND status = 'pending'",
    userId,
  );
  if (pending.length === 0) return 0;

  run(
    `UPDATE invitations SET status = 'revoked', revoked_at = ?
      WHERE user_id = ? AND status = 'pending'`,
    new Date().toISOString(),
    userId,
  );
  for (const row of pending) {
    recordInvitationEvent({
      invitationId: row.id,
      event: "revoked",
      actorUserId,
      detail: "Account deactivated by an administrator",
    });
  }
  return pending.length;
}

export function markInvitationDelivery(
  invitationId: string,
  status: Exclude<DeliveryStatus, "pending">,
  detail?: string | null,
): void {
  run(
    `UPDATE invitations
        SET delivery_status = ?, delivery_error = ?,
            last_sent_at = CASE WHEN ? = 'sent' THEN ? ELSE last_sent_at END,
            send_count = send_count + 1
      WHERE id = ?`,
    status,
    detail ? detail.slice(0, 300) : null,
    status,
    new Date().toISOString(),
    invitationId,
  );
  recordInvitationEvent({
    invitationId,
    event: status === "sent" ? "email_sent" : "email_failed",
    detail: status === "sent" ? "Invitation email accepted by the provider" : detail ?? status,
  });
}

export class InvitationError extends Error {
  constructor(
    readonly code:
      | "invalid"
      | "used"
      | "expired"
      | "deactivated"
      | "weak_password",
    message: string,
  ) {
    super(message);
    this.name = "InvitationError";
  }
}

/**
 * Consumes an invitation and sets the account password.
 *
 * Runs in a single write transaction: the invitation is re-read and re-checked
 * inside it, so two concurrent requests cannot both succeed. Setting a password
 * also destroys every existing session for that account.
 */
export function acceptInvitation(
  token: string,
  passwordHash: string,
): { userId: string; role: string; kind: InvitationKind } {
  return transaction(() => {
    const row = one<InvitationRow & { role: string; user_deactivated_at: string | null }>(
      `SELECT i.id, i.user_id, i.student_id, i.kind, i.email, i.status,
              i.created_at, i.expires_at, i.accepted_at, i.revoked_at,
              i.created_by_user_id, i.last_sent_at, i.send_count,
              i.delivery_status, i.delivery_error, i.note,
              u.role, u.deactivated_at AS user_deactivated_at
         FROM invitations i
         JOIN users u ON u.id = i.user_id
        WHERE i.token_hash = ?`,
      hashInvitationToken(token),
    );

    if (!row) throw new InvitationError("invalid", "This invitation is not valid.");
    if (row.status !== "pending") {
      throw new InvitationError("used", "This invitation has already been used.");
    }
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      throw new InvitationError("expired", "This invitation has expired.");
    }
    if (row.kind === "reset" && row.user_deactivated_at) {
      throw new InvitationError(
        "deactivated",
        "This account is deactivated. Contact the academy.",
      );
    }

    const now = new Date().toISOString();
    run(
      `UPDATE users
          SET password_hash = ?, must_change_password = 0, updated_at = ?,
              deactivated_at = CASE WHEN ? = 'reset' THEN deactivated_at ELSE NULL END
        WHERE id = ?`,
      passwordHash,
      now,
      row.kind,
      row.user_id,
    );
    run(
      `UPDATE invitations SET status = 'accepted', accepted_at = ?
        WHERE id = ? AND status = 'pending'`,
      now,
      row.id,
    );
    run("DELETE FROM sessions WHERE user_id = ?", row.user_id);
    recordInvitationEvent({
      invitationId: row.id,
      event: "accepted",
      actorUserId: row.user_id,
      detail: row.kind === "reset" ? "Password reset completed" : "Account activated",
    });

    return { userId: row.user_id, role: row.role, kind: row.kind };
  });
}
