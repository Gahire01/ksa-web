import nodemailer, { type Transporter } from "nodemailer";
import { siteConfig } from "@/lib/site";

export interface ContactEmailInput {
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
}

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

interface SendEmailResult {
  ok: boolean;
  messageId?: string;
  reason?: "not_configured" | "delivery_failed";
}

const ACADEMY_NAME = siteConfig.name;
const ACADEMY_EMAIL = siteConfig.email;
const ACADEMY_PHONE = siteConfig.phoneNumbers[0]?.number ?? "";
const ACADEMY_URL = siteConfig.siteUrl.replace(/\/$/, "");

let cachedTransporter: Transporter | null = null;

function env(...names: string[]): string {
  for (const name of names) {
    const value = process.env[name];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function gmailUser() {
  return env("GMAIL_USER", "Gmail_user");
}

function gmailAppPassword() {
  return env("GMAIL_APP_PASSWORD", "Gmail_app_password").replace(/\s+/g, "");
}

function senderAddress() {
  return env("EMAIL_FROM", "Email_from") || `${ACADEMY_NAME} <${gmailUser()}>`;
}

function contactInbox() {
  return env("CONTACT_TO_EMAIL") || ACADEMY_EMAIL;
}

function cleanHeader(value: string, maxLength = 180) {
  return value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function nl2br(value: string) {
  return escapeHtml(value).replace(/\r?\n/g, "<br />");
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "there";
}

function getTransporter(): Transporter | null {
  const user = gmailUser();
  const pass = gmailAppPassword();
  if (!user || !pass) return null;

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass },
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 30_000,
      tls: { minVersion: "TLSv1.2" },
    });
  }

  return cachedTransporter;
}

export function isEmailConfigured() {
  return Boolean(gmailUser() && gmailAppPassword());
}

async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const transporter = getTransporter();
  if (!transporter) {
    return { ok: false, reason: "not_configured" };
  }

  try {
    const info = await transporter.sendMail({
      from: senderAddress(),
      to: input.to,
      replyTo: input.replyTo ? cleanHeader(input.replyTo, 254) : undefined,
      subject: cleanHeader(input.subject),
      text: input.text,
      html: input.html,
    });
    return { ok: true, messageId: info.messageId };
  } catch (error) {
    const details = error as { code?: string; command?: string; responseCode?: number };
    console.error("[email] delivery failed", {
      code: details.code,
      command: details.command,
      responseCode: details.responseCode,
    });
    return { ok: false, reason: "delivery_failed" };
  }
}

function layout(title: string, preview: string, body: string) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#eef3f6;color:#263842;font-family:Arial,Helvetica,sans-serif;line-height:1.6;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preview)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef3f6;">
      <tr>
        <td align="center" style="padding:28px 12px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;">
            <tr>
              <td style="padding:22px 28px;background:#173d70;border-top:5px solid #a51f3d;border-radius:6px 6px 0 0;color:#fff;">
                <div style="margin-bottom:8px;color:#b9d4e7;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;">${escapeHtml(ACADEMY_NAME)}</div>
                <div style="font-size:24px;font-weight:800;line-height:1.25;">${escapeHtml(title)}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;background:#fff;border:1px solid #e0e7eb;border-top:0;border-radius:0 0 6px 6px;font-size:14px;color:#33464f;">
                ${body}
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px;color:#74838b;font-size:11px;line-height:1.6;">
                <strong style="color:#33464f;">${escapeHtml(ACADEMY_NAME)}</strong><br />
                ${escapeHtml(siteConfig.address)}<br />
                <a href="mailto:${escapeHtml(ACADEMY_EMAIL)}" style="color:#1679b4;text-decoration:none;">${escapeHtml(ACADEMY_EMAIL)}</a>
                ${ACADEMY_PHONE ? ` &middot; ${escapeHtml(ACADEMY_PHONE)}` : ""}<br />
                <a href="${escapeHtml(ACADEMY_URL)}" style="color:#1679b4;text-decoration:none;">${escapeHtml(ACADEMY_URL.replace(/^https?:\/\//, ""))}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function detailRow(label: string, value: string, href?: string) {
  return `<tr>
    <td style="padding:7px 12px 7px 0;color:#74838b;font-size:12px;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td>
    <td style="padding:7px 0;color:#263842;font-size:13px;vertical-align:top;">${
      href
        ? `<a href="${escapeHtml(href)}" style="color:#1679b4;text-decoration:none;">${escapeHtml(value)}</a>`
        : escapeHtml(value)
    }</td>
  </tr>`;
}

export async function sendContactEmails(input: ContactEmailInput) {
  if (!isEmailConfigured()) {
    return {
      ok: false as const,
      message:
        "Email delivery is not configured yet. Please contact us directly at " + ACADEMY_EMAIL + ".",
    };
  }

  const phoneHref = input.phone ? `tel:${input.phone.replace(/[^\d+]/g, "")}` : undefined;
  const adminText = [
    "New contact inquiry",
    "",
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    `Phone: ${input.phone || "Not provided"}`,
    `Topic: ${input.topic}`,
    "",
    "Message:",
    input.message,
  ].join("\n");

  const adminHtml = layout(
    "New contact inquiry",
    `${input.name} sent a message about ${input.topic}.`,
    `<p style="margin:0 0 16px;">A visitor submitted the contact form on the academy website.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:20px;border-top:1px solid #e8edf0;border-bottom:1px solid #e8edf0;">
      ${detailRow("Name", input.name)}
      ${detailRow("Email", input.email, `mailto:${input.email}`)}
      ${detailRow("Phone", input.phone || "Not provided", phoneHref)}
      ${detailRow("Topic", input.topic)}
    </table>
    <div style="margin:0 0 6px;color:#74838b;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;">Message</div>
    <div style="padding:16px;background:#f7f9fa;border-left:4px solid #a51f3d;color:#33464f;font-size:14px;line-height:1.65;">${nl2br(input.message)}</div>
    <p style="margin:22px 0 0;color:#74838b;font-size:12px;">Reply directly to this email to respond to ${escapeHtml(input.name)}.</p>`,
  );

  const notification = await sendEmail({
    to: contactInbox(),
    replyTo: input.email,
    subject: `New contact inquiry: ${input.topic} - ${input.name}`,
    html: adminHtml,
    text: adminText,
  });

  if (!notification.ok) {
    return {
      ok: false as const,
      message:
        notification.reason === "not_configured"
          ? "Email delivery is not configured yet. Please contact us directly at " + ACADEMY_EMAIL + "."
          : "We could not send your message right now. Please try again or email us at " + ACADEMY_EMAIL + ".",
    };
  }

  const confirmationText = [
    `Hi ${firstName(input.name)},`,
    "",
    `Thanks for contacting ${ACADEMY_NAME}. We received your message and will reply to this email during academy hours.`,
    "",
    `Topic: ${input.topic}`,
    "",
    "Your message:",
    input.message,
    "",
    `If you need to reach us sooner, call ${ACADEMY_PHONE} or email ${ACADEMY_EMAIL}.`,
    "",
    ACADEMY_NAME,
  ].join("\n");

  const confirmationHtml = layout(
    "We received your message",
    "The academy team has your message and will be in touch.",
    `<p style="margin:0 0 14px;">Hi ${escapeHtml(firstName(input.name))},</p>
    <p style="margin:0 0 14px;">Thanks for contacting ${escapeHtml(ACADEMY_NAME)}. We received your message and will reply to this email during academy hours.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;border-top:1px solid #e8edf0;border-bottom:1px solid #e8edf0;">
      ${detailRow("Topic", input.topic)}
      ${detailRow("Sent to", ACADEMY_EMAIL, `mailto:${ACADEMY_EMAIL}`)}
    </table>
    <div style="margin:0 0 6px;color:#74838b;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;">Your message</div>
    <div style="padding:16px;background:#f7f9fa;border-left:4px solid #a51f3d;color:#33464f;font-size:14px;line-height:1.65;">${nl2br(input.message)}</div>
    <p style="margin:22px 0 0;color:#74838b;font-size:12px;">If you need us sooner, call <a href="tel:${escapeHtml(ACADEMY_PHONE.replace(/[^\d+]/g, ""))}" style="color:#1679b4;text-decoration:none;">${escapeHtml(ACADEMY_PHONE)}</a>.</p>`,
  );

  const confirmation = await sendEmail({
    to: input.email,
    replyTo: contactInbox(),
    subject: "We received your message - Kigali Safety Academy",
    html: confirmationHtml,
    text: confirmationText,
  });

  if (!confirmation.ok) {
    console.error("[email] contact confirmation failed");
  }

  return {
    ok: true as const,
    message: `Thanks, ${firstName(input.name)}. Your message has reached the academy team, and a confirmation has been sent to ${input.email}.`,
  };
}

export async function sendNewsletterWelcome(email: string) {
  if (!isEmailConfigured()) {
    return {
      ok: false as const,
      message:
        "Email delivery is not configured yet. Please contact us directly at " + ACADEMY_EMAIL + ".",
    };
  }

  const text = [
    "Welcome to Kigali Safety Academy updates",
    "",
    "You are on the list for occasional academy news, practical training guidance, and new resources.",
    "",
    `If this was not you, reply to this email and we will remove it from our updates.`,
    "",
    ACADEMY_NAME,
    ACADEMY_EMAIL,
  ].join("\n");

  const html = layout(
    "You're on the list",
    "Occasional academy news, training guidance, and new resources.",
    `<p style="margin:0 0 14px;">Welcome to ${escapeHtml(ACADEMY_NAME)} updates.</p>
    <p style="margin:0 0 14px;">You are on the list for occasional academy news, practical training guidance, and new resources.</p>
    <p style="margin:0 0 20px;">If this was not you, reply to this email and we will remove it from our updates.</p>
    <a href="${escapeHtml(ACADEMY_URL)}/courses" style="display:inline-block;padding:12px 20px;background:#a51f3d;border-radius:3px;color:#fff;font-size:13px;font-weight:700;text-decoration:none;">Explore the course catalog</a>`,
  );

  const result = await sendEmail({
    to: email,
    replyTo: contactInbox(),
    subject: "Welcome to Kigali Safety Academy updates",
    html,
    text,
  });

  if (!result.ok) {
    return {
      ok: false as const,
      message:
        result.reason === "not_configured"
          ? "Email delivery is not configured yet. Please contact us directly at " + ACADEMY_EMAIL + "."
          : "We could not complete your subscription right now. Please try again later.",
    };
  }

  return {
    ok: true as const,
    message: "Check your inbox for a welcome email from the academy.",
  };
}
