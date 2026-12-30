import { waitUntil } from "@vercel/functions";
import { emailShell, emailButton as cta, emailCode, emailReference, ensureBrandedEmail, emailLogoAttachment, professionalEmailBody, emailPlainText } from "@/lib/email/design";
export { emailShell } from "@/lib/email/design";
import { cleanupCustomerActionSessions } from "@/lib/aio/customer-session-cleanup";
import nodemailer from "nodemailer";
import { smtpCredentials } from "@/lib/email/credentials";
import { prepareReplyThread, registerThreadMessage, ticketEmailHeaders, type ReplyThread } from "@/lib/email/threading";
import {
  enqueueMail,
  processMailJob,
  drainMailQueue,
  type QueuedMail,
} from "@/lib/mail-queue";

export type EmailType = string;
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.APP_URL ||
  "https://auronixcommerce.com"
).replace(/\/+$/, "");
export const BUSINESS_EMAIL =
  process.env.MAIL_FROM ||
  process.env.SMTP_USER ||
  process.env.SMTP_EMAIL ||
  "business@auronixcommerce.com";
export const NOTIFICATION_EMAIL =
  process.env.MAIL_NOTIFICATION_EMAIL ||
  process.env.MAIL_FROM ||
  BUSINESS_EMAIL;
export const SUPPORT_EMAIL =
  process.env.MAIL_SUPPORT_EMAIL ||
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL ||
  BUSINESS_EMAIL;
const MAIL_FROM_NAME = process.env.MAIL_FROM_NAME || "Auronix Commerce LLC";
const credentials = smtpCredentials();
const SMTP_USER = credentials.user || BUSINESS_EMAIL.trim();
const SMTP_PASSWORD = credentials.password;
const SMTP_HOST =
  process.env.SMTP_HOST ||
  (/@gmail\.com$/i.test(SMTP_USER) ? "smtp.gmail.com" : "smtp.hostinger.com");
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_SECURE = process.env.SMTP_SECURE
  ? process.env.SMTP_SECURE === "true"
  : SMTP_PORT === 465;

type MailOptions = {
  threadId?: string;
  automated?: boolean;
  idempotencyKey?: string;
  expiresAt?: number;
  messageId?: string;
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  fromName?: string;
  inReplyTo?: string;
  references?: string[];
  attachments?: Array<{
    filename: string;
    content: Buffer;
    contentType?: string;
    cid?: string;
    contentDisposition?: "inline" | "attachment";
  }>;
};
const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

function safeAbsoluteUrl(value: unknown, fallback: string) {
  try {
    const url = new URL(String(value || fallback), SITE_URL);
    return ["https:", "http:"].includes(url.protocol)
      ? url.toString()
      : fallback;
  } catch {
    return fallback;
  }
}

function createMailTransport(port = SMTP_PORT, secure = SMTP_SECURE) {
  return nodemailer.createTransport({
    connectionTimeout: 7000,
    greetingTimeout: 7000,
    socketTimeout: 10000,
    host: SMTP_HOST,
    port,
    secure,
    requireTLS: !secure,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  });
}

function mailTransportCandidates() {
  const candidates = [{ port: SMTP_PORT, secure: SMTP_SECURE }];
  if (/(?:gmail|hostinger)\.com$/i.test(SMTP_HOST)) {
    const fallback =
      SMTP_PORT === 465
        ? { port: 587, secure: false }
        : { port: 465, secure: true };
    candidates.push(fallback);
  }
  return candidates;
}

async function sendDirect(sender: string, options: MailOptions) {
  if (!options.to || (Array.isArray(options.to) && !options.to.length))
    throw new Error("Email recipient is required.");
  if (!SMTP_PASSWORD)
    throw new Error(
      "Email service is not configured. Set SMTP_PASSWORD, SMTP_PASS or SMTP_APP_PASSWORD.",
    );
  let lastError: unknown;
  const senders = Array.from(
    new Set([sender, SMTP_USER].map((value) => value.trim()).filter(Boolean)),
  );
  for (const senderAddress of senders) {
    for (const candidate of mailTransportCandidates()) {
      try {
        const result = await createMailTransport(
          candidate.port,
          candidate.secure,
        ).sendMail({
          messageId: options.messageId,
          from: {
            name: options.fromName || MAIL_FROM_NAME,
            address: senderAddress,
          },
          to: options.to,
          subject: options.subject,
          html: ensureBrandedEmail(options.html, options.subject),
          text: options.text || emailPlainText(ensureBrandedEmail(options.html, options.subject)),
          replyTo: options.replyTo || SUPPORT_EMAIL,
          inReplyTo: options.inReplyTo,
          references: options.references,
          headers: options.automated ? { "Auto-Submitted":"auto-replied", "X-Auto-Response-Suppress":"All" } : undefined,
          attachments: [...(options.attachments || []).filter(a => a.cid !== "auronix-brand-o"), emailLogoAttachment()],
        });
        if (
          !Array.isArray(result.accepted) ||
          result.accepted.length === 0 ||
          (result.rejected?.length || 0) > 0
        ) {
          const error = new Error(
            "The email service did not accept every recipient.",
          );
          (error as any).partialAcceptance = result.accepted?.length > 0;
          throw error;
        }
        return { ...result, success: true };
      } catch (error) {
        if (
          (error as any)?.partialAcceptance ||
          (error as any)?.code === "EAUTH" ||
          [550, 551, 553, 554].includes(Number((error as any)?.responseCode))
        )
          throw error;
        lastError = error;
      }
    }
  }
  throw lastError || new Error("The email service is unavailable.");
}

async function deliverQueued(mail: QueuedMail, id: string) {
  if (mail.options.threadId && typeof mail.options.to === "string")
    await registerThreadMessage(`<auronix-${id}@auronixcommerce.com>`, mail.options.threadId, mail.options.to);
  return sendDirect(mail.sender, {
    ...mail.options,
    messageId: `<auronix-${id}@auronixcommerce.com>`,
  } as MailOptions);
}
async function sendWithSender(sender: string, options: MailOptions, defer = false) {
  const id = await enqueueMail({ sender, options });
  if (options.threadId && typeof options.to === "string")
    await registerThreadMessage(`<auronix-${id}@auronixcommerce.com>`, options.threadId, options.to);
  if (defer && process.env.VERCEL === "1") {
    waitUntil(processMailJob(id, deliverQueued).catch(() => undefined));
    return { success: true, queued: true, queueId: id };
  }
  return processMailJob(id, deliverQueued);
}
export async function retryQueuedEmail(id: string) {
  return processMailJob(id, deliverQueued);
}
export async function processEmailQueue() {
  await cleanupCustomerActionSessions();
  return drainMailQueue(deliverQueued);
}

export const sendNotificationMail = (options: MailOptions) =>
  sendWithSender(NOTIFICATION_EMAIL, options);
export const sendBusinessMail = (options: MailOptions) =>
  sendWithSender(BUSINESS_EMAIL, options);

export async function sendProfessionalEmail(value: any, type = "") {
  let threadId: string | undefined;
  if (value?.replyThread && typeof (value?.to || value?.email) === "string") {
    const thread = await prepareReplyThread(value.replyThread as ReplyThread, value.to || value.email, String(value.subject || "Auronix update"));
    threadId = thread.ticketId;
    if (thread.created) {
      const { scheduleOfflineSupport } = await import("@/lib/support/dispatch");
      scheduleOfflineSupport(threadId);
    }
  }
  const body = String(value?.body || value?.text || "");
  const html =
    value?.html ||
    (value?.htmlBody
      ? emailShell({
          preheader: value?.subject || "Auronix Commerce",
          title: value?.subject || "Auronix Commerce",
          body: value.htmlBody,
        })
      : emailShell({
          preheader: value?.subject || "Auronix Commerce update",
          title: value?.subject || "Auronix Commerce",
          body: professionalEmailBody(body, value?.subject || "An update from Auronix", value?.name),
        }));
  const systemTypes = [
    "notification",
    "notifications",
    "admin",
    "sellerInvitation",
    "seller-invitation",
    "passwordReset",
    "password-reset",
  ];
  return sendWithSender(
    systemTypes.includes(type || value?.type)
      ? NOTIFICATION_EMAIL
      : BUSINESS_EMAIL,
    {
      threadId,
      automated: value?.automated,
      idempotencyKey: value?.idempotencyKey,
      expiresAt: value?.expiresAt,
      to: value?.to || value?.recipient || value?.email,
      subject: `${threadId ? `[AX:${threadId}] ` : ""}${String(value?.subject || "Auronix Commerce LLC").replace(/\[AX:[\w-]+\]\s*/g, "")}`,
      html,
      text: value?.text || body,
      replyTo: threadId ? (process.env.IMAP_USER || SMTP_USER || SUPPORT_EMAIL) : value?.replyTo,
      inReplyTo: value?.inReplyTo,
      references: value?.references,
      attachments: value?.attachments,
    },
    value?.deferDelivery === true,
  );
}

export async function sendSellerInvitationEmail(input: {
  email: string;
  name?: string;
  businessName?: string;
  invitationUrl: string;
  expiresAt?: number;
}) {
  const url = safeAbsoluteUrl(
    input.invitationUrl,
    `${SITE_URL}/seller/activate`,
  );
  const expiry = input.expiresAt
    ? new Date(input.expiresAt).toLocaleString("en-US", {
        timeZone: "UTC",
        dateStyle: "medium",
        timeStyle: "short",
      }) + " UTC"
    : "48 hours";
  const html = emailShell({
    preheader: "Your Auronix seller application has been approved.",
    title: "Create your seller account",
    category: "PARTNER RELATIONS",
    footerNote:
      "For your security, this invitation can be used once and should not be forwarded.",
    body: `<h1 style="font:700 36px/1.12 Arial,Helvetica,sans-serif;margin:0 0 22px">Your application is approved</h1><p>Hello ${escapeHtml(input.name || "Seller")},</p><p>You can now create your Auronix Commerce seller account. This secure, one-time invitation expires ${input.expiresAt ? `on <strong>${escapeHtml(expiry)}</strong>` : `in <strong>${expiry}</strong>`}.</p>${cta("Create seller account", url)}<p class="email-muted" style="color:#53617a;font-size:14px;line-height:1.55">If you did not expect this message, contact our team. Never share this link or your password.</p>`,
  });
  return sendNotificationMail({
    expiresAt: input.expiresAt,
    to: input.email,
    subject: "Create your Auronix Commerce seller account",
    html,
    text: `Hello ${input.name || "Seller"},\n\nYour application is approved. Create your account using this one-time link:\n${url}\n\nThe invitation expires ${input.expiresAt ? `on ${expiry}` : "in 48 hours"}. If you did not expect this message, contact ${SUPPORT_EMAIL}.`,
  });
}

export async function sendPasswordResetEmail(input: {
  email: string;
  name?: string;
  resetUrl: string;
}) {
  const url = safeAbsoluteUrl(input.resetUrl, `${SITE_URL}/forgot-password`);
  const html = emailShell({
    preheader: "Use this secure link to reset your Auronix password.",
    title: "Reset your password",
    footerNote: "This security link is time-limited and can only be used once.",
    body: `<h1 style="font:700 36px/1.12 Arial,Helvetica,sans-serif;margin:0 0 22px">Reset your password</h1><p>Hello ${escapeHtml(input.name || "there")},</p><p>We received a request to reset your Auronix Commerce account password.</p>${cta("Reset password", url)}<p class="email-muted" style="color:#53617a;font-size:14px;line-height:1.55">If you did not request a password reset, you can safely ignore this email. Your password will not change.</p>`,
  });
  return sendNotificationMail({
    expiresAt: Date.now() + 55 * 60_000,
    to: input.email,
    subject: "Reset your Auronix Commerce password",
    html,
    text: `Hello ${input.name || "there"},\n\nReset your password using this secure link:\n${url}\n\nIf you did not request this, ignore this email. Contact ${SUPPORT_EMAIL} if you need help.`,
  });
}

export async function sendSellerEmailVerification(input: {
  email: string;
  code: string;
  expiresAt: number;
}) {
  const expiry = new Date(input.expiresAt).toLocaleTimeString("en-US", {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
  });
  const html = emailShell({
    preheader: "Your seller application verification code is inside.",
    title: "Verify your seller application email",
    footerNote:
      "Never share this verification code. Auronix representatives will not ask you for it.",
    body: `<h1 style="font:700 36px/1.12 Arial,Helvetica,sans-serif;margin:0 0 22px">Verify your email</h1><p>Enter this six-digit code in the Auronix seller application:</p>${emailCode(input.code)}<p>The code expires at <strong>${escapeHtml(expiry)} UTC</strong>.</p>`,
  });
  return sendNotificationMail({
    expiresAt: input.expiresAt,
    to: input.email,
    subject: `${input.code} — Verify your Auronix seller application`,
    html,
    text: `Your Auronix seller application verification code is ${input.code}. It expires at ${expiry} UTC. Never share this code.`,
  });
}

export async function sendSellerResumeIdEmail(input: {
  email: string;
  resumeId: string;
}) {
  const url = `${SITE_URL}/seller/apply`;
  const html = emailShell({
    preheader: "Your seller application progress has been saved.",
    title: "Resume your seller application",
    footerNote:
      "Keep your resume ID private. It provides access to your unfinished application.",
    body: `<h1 style="font:700 36px/1.12 Arial,Helvetica,sans-serif;margin:0 0 22px">Your progress is saved</h1><p>Use the private resume ID below to continue your Auronix seller application:</p>${emailReference("RESUME ID", input.resumeId)}${cta("Resume application", url)}<p class="email-muted" style="color:#53617a;font-size:14px;line-height:1.55">If you did not start this application, contact support.</p>`,
  });
  return sendNotificationMail({
    to: input.email,
    subject: "Resume your Auronix seller application",
    html,
    text: `Your seller application progress is saved. Resume at ${url} using private resume ID: ${input.resumeId}.`,
  });
}

export async function sendNewsletterUnsubscribeEmail(input: {
  email: string;
  unsubscribeUrl: string;
  code: string;
  expiresAt: number;
}) {
  const url = safeAbsoluteUrl(
    input.unsubscribeUrl,
    `${SITE_URL}/newsletter/unsubscribe`,
  );
  const expiry = new Date(input.expiresAt).toLocaleTimeString("en-US", {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
  });
  const html = emailShell({
    preheader:
      "Confirm that you want to stop receiving Auronix Commerce newsletters.",
    title: "Confirm newsletter unsubscribe",
    footerNote:
      "This link and verification code expire soon. If you did not request this, no action is required.",
    body: `<h1 style="font:700 36px/1.12 Arial,Helvetica,sans-serif;margin:0 0 22px">Unsubscribe from newsletters?</h1><p>We received a request to stop newsletter emails for <strong>${escapeHtml(input.email)}</strong>.</p>${cta("Review unsubscribe request", url)}<p>Or enter this six-digit confirmation code on the unsubscribe page:</p>${emailCode(input.code)}<p class="email-muted" style="color:#53617a;font-size:14px;line-height:1.55">The link and code expire at <strong>${escapeHtml(expiry)} UTC</strong>. You will remain subscribed until you confirm.</p>`,
  });
  return sendNotificationMail({
    to: input.email,
    subject: "Confirm your Auronix newsletter unsubscribe request",
    html,
    text: `Confirm that you want to unsubscribe from Auronix Commerce newsletters:\n${url}\n\nConfirmation code: ${input.code}\nExpires at ${expiry} UTC. If you did not request this, no action is required.`,
  });
}

export async function sendNewsletterOptInEmail(input: {
  email: string;
  confirmationUrl: string;
  expiresAt: number;
}) {
  const url = safeAbsoluteUrl(
    input.confirmationUrl,
    `${SITE_URL}/newsletter/confirm`,
  );
  const expiry =
    new Date(input.expiresAt).toLocaleString("en-US", {
      timeZone: "UTC",
      dateStyle: "medium",
      timeStyle: "short",
    }) + " UTC";
  const html = emailShell({
    preheader: "Confirm your Auronix Commerce newsletter subscription.",
    title: "Confirm your newsletter subscription",
    footerNote:
      "You will not receive newsletters unless you confirm. If you did not request this, no action is required.",
    body: `<h1 style="font:700 36px/1.12 Arial,Helvetica,sans-serif;margin:0 0 22px">One click to confirm</h1><p>Confirm that <strong>${escapeHtml(input.email)}</strong> should receive Auronix Commerce newsletters.</p>${cta("Confirm subscription", url)}<p class="email-muted" style="color:#53617a;font-size:14px;line-height:1.55">This secure confirmation link expires on <strong>${escapeHtml(expiry)}</strong>.</p>`,
  });
  return sendNotificationMail({
    to: input.email,
    subject: "Confirm your Auronix Commerce newsletter subscription",
    html,
    text: `Confirm your Auronix Commerce newsletter subscription:\n${url}\n\nThis link expires on ${expiry}. If you did not request this, no action is required.`,
  });
}

export async function sendAdminMfaCodeEmail(input: {
  email: string;
  code: string;
  expiresAt: number;
  device?: string;
}) {
  const expiry = new Date(input.expiresAt).toLocaleTimeString("en-US", {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
  });
  const html = emailShell({
    preheader: "Verify your Auronix Admin sign-in.",
    title: "Admin sign-in verification",
    footerNote:
      "This code protects administrative access. Never share it with anyone, including Auronix support.",
    body: `<h1 style="font:700 36px/1.12 Arial,Helvetica,sans-serif;margin:0 0 22px">Verify admin sign-in</h1><p>Enter this one-time code to continue signing in${input.device ? ` from <strong>${escapeHtml(input.device)}</strong>` : ""}:</p>${emailCode(input.code)}<p>The code expires at <strong>${escapeHtml(expiry)} UTC</strong>.</p>`,
  });
  return sendNotificationMail({
    expiresAt: input.expiresAt,
    to: input.email,
    subject: `${input.code} — Auronix Admin security code`,
    html,
    text: `Your Auronix Admin security code is ${input.code}. It expires at ${expiry} UTC. Never share this code.`,
  });
}

export async function sendTicketResponseEmail(
  input: any,
  positionalSubject?: string,
  positionalMessage?: string,
) {
  if (typeof input === "string")
    input = {
      email: input,
      subject: positionalSubject,
      message: positionalMessage,
    };
  const message = String(
    input.message || input.response || input.body || input.text || "",
  );
  const ticketId = typeof input.ticketId === "string" && /^[\w-]{1,160}$/.test(input.ticketId) ? input.ticketId : undefined;
  const subject = `${ticketId ? `[AX:${ticketId}] ` : ""}${String(input.subject || "Auronix Commerce support response").replace(/\[AX:[\w-]+\]\s*/g, "")}`;
  const headers = ticketId ? await ticketEmailHeaders(ticketId) : {};
  const html = emailShell({
    preheader: subject,
    title: subject,
    category: "AURONIX SUPPORT",
    body: `<h1>${input.automated ? "AIO has a next step for you." : "An update from your team."}</h1>${professionalEmailBody(message, "", undefined).replace(/^<h1>[\s\S]*?<\/h1><p>Hello,<\/p>/, "")}${ticketId ? emailReference("SUPPORT REFERENCE", ticketId) : ""}<p style="margin-top:24px">Reply to this email to continue the conversation.</p>`,
    footerNote: input.automated ? "This reply was prepared by AIO, Auronix’s automated assistant, while the team was offline. Requests requiring a decision remain with the team." : "Your reply will be added to the same Auronix support conversation.",
  });
  return sendBusinessMail({
    threadId: ticketId,
    automated: input.automated === true,
    ...headers,
    idempotencyKey: input.idempotencyKey,
    to: input.email || input.recipient || input.to,
    subject,
    html,
    text: message,
    replyTo: process.env.IMAP_USER || SMTP_USER || SUPPORT_EMAIL,
  });
}

export async function verifyMailConnection() {
  if (!SMTP_PASSWORD)
    throw new Error(
      "Email service is not configured. Set SMTP_PASSWORD, SMTP_PASS or SMTP_APP_PASSWORD.",
    );
  let lastError: unknown;
  for (const candidate of mailTransportCandidates()) {
    try {
      await createMailTransport(candidate.port, candidate.secure).verify();
      return true;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("The email service is unavailable.");
}

export function mailConfigurationStatus() {
  return {
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    usernameConfigured: !!SMTP_USER,
    passwordConfigured: !!SMTP_PASSWORD,
    sender: NOTIFICATION_EMAIL,
  };
}
export function mailFailureMessage(error: unknown) {
  const e = error as { code?: string; responseCode?: number };
  if (!SMTP_PASSWORD)
    return "The deployment is missing SMTP_PASSWORD, SMTP_PASS or SMTP_APP_PASSWORD. Configure the mailbox password in the hosting environment.";
  if (e?.code === "EAUTH" || e?.responseCode === 535)
    return "The mail server rejected SMTP authentication. Check SMTP_USER and its mailbox password in the deployment settings.";
  if (
    ["ETIMEDOUT", "ECONNECTION", "ECONNREFUSED", "EDNS"].includes(e?.code || "")
  )
    return "The website could not connect to the mail server. Check SMTP_HOST, SMTP_PORT and hosting network access.";
  return "The mail provider did not accept this request. Check the sender authorization and provider delivery logs.";
}
