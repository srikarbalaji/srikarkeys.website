import type { IssuedInvitation } from "@/lib/admin/provisioning";

/**
 * The page returned immediately after an invitation is issued.
 *
 * The raw token exists only in this response and in any email sent at the same
 * moment; it is never stored or placed in a URL. That is why this is rendered
 * directly rather than redirecting with the link in a query string.
 */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const roleLabel: Record<string, string> = {
  student: "Student",
  teacher: "Teacher",
  parent: "Parent / guardian",
  reset: "Password reset",
};

function deliveryNote(invitation: IssuedInvitation): {
  tone: "ok" | "warn";
  text: string;
} {
  switch (invitation.delivery) {
    case "sent":
      return { tone: "ok", text: "Email accepted by the provider for delivery." };
    case "not_configured":
      return {
        tone: "warn",
        text: "Email delivery is not configured yet. Share this link manually.",
      };
    case "failed":
      return {
        tone: "warn",
        text: `Email could not be sent${
          invitation.deliveryDetail ? ` (${invitation.deliveryDetail})` : ""
        }. Share this link manually.`,
      };
    default:
      return {
        tone: "ok",
        text: "Share this link directly — it works without email delivery.",
      };
  }
}

export function renderInvitationIssuedPage(input: {
  title: string;
  summary: string;
  invitations: IssuedInvitation[];
  backHref: string;
  backLabel: string;
}): string {
  const cards = input.invitations
    .map((invitation) => {
      const note = deliveryNote(invitation);
      const expiry = new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      }).format(new Date(invitation.expiresAt));

      return `
      <section class="card">
        <p class="eyebrow">${escapeHtml(roleLabel[invitation.kind] ?? invitation.kind)} · ${escapeHtml(invitation.recipientName)}</p>
        <p class="muted">${escapeHtml(invitation.email)}</p>
        <div class="linkbox"><code id="link-${escapeHtml(invitation.id)}">${escapeHtml(invitation.url)}</code></div>
        <div class="actions">
          <button type="button" class="button" data-url="${escapeHtml(invitation.url)}">Copy link</button>
          <a class="quiet" href="${escapeHtml(invitation.url)}" target="_blank" rel="noreferrer">Open link</a>
        </div>
        <p class="note ${note.tone}">${escapeHtml(note.text)}</p>
        <p class="muted small">Single use · expires ${escapeHtml(expiry)}</p>
      </section>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${escapeHtml(input.title)} · SriKeys Academy</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin:0; background:#faf6ef; color:#2b241d; font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 40px 20px 64px; }
  header { border-bottom: 1px solid #e7ddcd; padding-bottom: 20px; margin-bottom: 24px; }
  .brand { font-size: 12px; letter-spacing:.16em; text-transform:uppercase; color:#a35a1f; margin:0; }
  h1 { font-size: 26px; line-height:1.2; margin:10px 0 0; letter-spacing:-0.02em; }
  .summary { margin:12px 0 0; color:#6b6158; font-size:15px; line-height:1.6; }
  .card { background:#fff; border:1px solid #e7ddcd; border-radius:16px; padding:20px; margin-bottom:16px; }
  .eyebrow { margin:0; font-size:12px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#a35a1f; }
  .muted { margin:6px 0 0; color:#6b6158; font-size:13px; }
  .small { font-size:12px; }
  .linkbox { margin-top:14px; background:#faf6ef; border:1px solid #e7ddcd; border-radius:10px; padding:12px; }
  code { font-size:12px; word-break:break-all; color:#2b241d; }
  .actions { display:flex; flex-wrap:wrap; align-items:center; gap:12px; margin-top:14px; }
  .button { appearance:none; border:0; cursor:pointer; background:#f07a24; color:#221a12; font-weight:700; font-size:14px; padding:10px 18px; border-radius:999px; }
  .button:hover { background:#e2681a; }
  .quiet { color:#a35a1f; font-weight:600; font-size:14px; }
  .note { margin:14px 0 0; font-size:13px; line-height:1.5; }
  .note.ok { color:#4d6b3f; }
  .note.warn { color:#8a4a16; }
  .back { display:inline-block; margin-top:8px; color:#6b6158; font-size:14px; }
  @media (max-width: 520px) { main { padding: 24px 16px 48px; } h1 { font-size:22px; } }
</style>
</head>
<body>
<main>
  <header>
    <p class="brand">SriKeys Academy · Admin Portal</p>
    <h1>${escapeHtml(input.title)}</h1>
    <p class="summary">${escapeHtml(input.summary)}</p>
  </header>
  ${cards}
  <a class="back" href="${escapeHtml(input.backHref)}">← ${escapeHtml(input.backLabel)}</a>
</main>
<script>
  document.querySelectorAll("button[data-url]").forEach(function (button) {
    button.addEventListener("click", function () {
      var url = button.getAttribute("data-url");
      var done = function () { button.textContent = "Copied"; setTimeout(function () { button.textContent = "Copy link"; }, 2000); };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(url).then(done).catch(function () { window.prompt("Copy this link", url); });
      } else {
        window.prompt("Copy this link", url);
      }
    });
  });
</script>
</body>
</html>`;
}

export function invitationPageResponse(html: string): Response {
  return new Response(html, {
    status: 201,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store, max-age=0",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
    },
  });
}
