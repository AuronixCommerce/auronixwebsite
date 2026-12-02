import { AURONIX_EMAIL_MARK } from "./brand-mark";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || "https://auronixcommerce.com").replace(/\/+$/, "");
const SUPPORT = process.env.MAIL_SUPPORT_EMAIL || process.env.NEXT_PUBLIC_SUPPORT_EMAIL || process.env.MAIL_FROM || process.env.SMTP_USER || "business@auronixcommerce.com";
export const EMAIL_BRAND_CID = "auronix-brand-o";
export const emailLogoAttachment = () => ({ filename: "auronix-o.png", content: Buffer.from(AURONIX_EMAIL_MARK, "base64"), contentType: "image/png", contentDisposition: "inline" as const, cid: EMAIL_BRAND_CID });
export const emailEscape = (value: unknown) => String(value ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");

export function emailCategory(title: string) {
  if (/code|verif|password|sign.?in|security|invitation/i.test(title)) return "ACCOUNT & SECURITY";
  if (/invoice|payment|credit|balance|billing|receipt/i.test(title)) return "DEVELOPER BILLING";
  if (/application|supplier|seller|document|partnership/i.test(title)) return "PARTNER RELATIONS";
  if (/transcript|conversation|AIO/i.test(title)) return "AIO WORKSPACE";
  if (/support|ticket|issue/i.test(title)) return "AURONIX SUPPORT";
  if (/newsletter|subscri/i.test(title)) return "AURONIX JOURNAL";
  return "AURONIX COMMERCE";
}

function emailSafeUrl(value: string) {
  try {
    const url = new URL(value, SITE);
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.href : SITE;
  } catch { return SITE; }
}

export function emailButton(label: string, url: string) {
  return `<table role="presentation" cellspacing="0" cellpadding="0" class="email-button-table" style="margin:28px 0"><tr><td bgcolor="#172236" style="border-radius:14px;text-align:center;mso-padding-alt:16px 26px"><a class="email-button" href="${emailEscape(emailSafeUrl(url))}" style="display:inline-block;padding:16px 26px;border:1px solid #172236;border-radius:14px;color:#ffffff;background:#172236;text-decoration:none;font-size:16px;line-height:22px;font-weight:700;mso-padding-alt:0">${emailEscape(label)}</a></td></tr></table>`;
}

export function emailCode(code: string, note = "YOUR ONE-TIME CODE") {
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:28px 0"><tr><td class="email-code-card" align="center" bgcolor="#f3f6fa" style="padding:26px 12px;border:1px solid #dce4ef;border-radius:18px"><p class="email-muted" style="margin:0 0 14px;font-size:12px;line-height:18px;letter-spacing:1.4px;font-weight:700;color:#5d6c80">${emailEscape(note)}</p><div dir="ltr" class="email-code" style="font-family:Consolas,'Courier New',monospace;font-size:38px;font-weight:700;line-height:48px;letter-spacing:9px;color:#172236;white-space:nowrap">${emailEscape(code)}</div><p class="email-muted" style="margin:16px 0 0;font-size:13px;line-height:20px;color:#5d6c80">Enter only on Auronix. Never share this code.</p></td></tr></table>`;
}

export function emailShell(input: { preheader: string; title: string; body: string; footerNote?: string; category?: string; footerHtml?: string }) {
  const support = emailEscape(SUPPORT), site = emailEscape(SITE);
  return `<!doctype html><html lang="en" xmlns="http://www.w3.org/1999/xhtml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><meta name="format-detection" content="telephone=no,address=no,email=no,date=no"><title>${emailEscape(input.title)}</title><style>
:root{color-scheme:light dark;supported-color-schemes:light dark}
body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}table{border-collapse:separate;mso-table-lspace:0pt;mso-table-rspace:0pt}img{border:0;outline:none;text-decoration:none}a{overflow-wrap:anywhere}.email-content{overflow-wrap:anywhere;word-break:break-word}.email-content h1{font-size:32px!important;letter-spacing:-1.1px;line-height:1.2!important;font-weight:700;margin:0 0 24px!important;color:#172236}.email-content h2,.email-content h3{letter-spacing:-.4px;color:#172236}.email-content p{margin-top:0}.email-content img{max-width:100%;height:auto}.email-content pre{white-space:pre-wrap;overflow-wrap:anywhere}.email-content table{max-width:100%}.email-content a{color:#24558a}
@media only screen and (max-width:480px){.email-outer{padding:18px 10px 0!important}.email-header,.email-content,.email-footer{padding-left:24px!important;padding-right:24px!important}.email-header{padding-top:26px!important;padding-bottom:26px!important}.email-content{padding-top:30px!important;padding-bottom:30px!important}.email-content h1{font-size:28px!important}.email-brand-name{font-size:18px!important}.email-brand-sub{font-size:10px!important;letter-spacing:1.8px!important}.email-code{font-size:32px!important;letter-spacing:7px!important}.email-button-table{width:100%!important}.email-button{display:block!important;text-align:center;padding-left:14px!important;padding-right:14px!important}.email-bottom{padding:24px 12px!important}}
@media(prefers-color-scheme:dark){body,.email-background{background:#10141c!important}.email-card,.email-content{background:#19212e!important;color:#dde3ec!important}.email-card{border-color:#344155!important}.email-content h1,.email-content h2,.email-content h3,.email-content strong{color:#f5f7fc!important}.email-content p{color:#dde3ec!important}.email-content a:not(.email-button),.email-footer a{color:#b9d4fa!important}.email-code-card,.email-content pre,.email-content code{background:#222e40!important;border-color:#40516b!important;color:#f5f7fc!important}.email-code{color:#f5f7fc!important}.email-content .email-muted,.email-muted{color:#aab8ca!important}.email-footer{background:#151d29!important;border-color:#344155!important;color:#aab8ca!important}.email-bottom{color:#aab8ca!important}.email-button{background:#e7edf7!important;border-color:#e7edf7!important;color:#172236!important}.email-content td,.email-content th{border-color:#40516b!important}}
</style></head><body data-auronix-email="v2" class="email-design-2026" style="margin:0;padding:0;background:#edf1f7;color:#445168;font-family:Arial,Helvetica,sans-serif"><div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${emailEscape(input.preheader)}&#847; &zwnj; &nbsp;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="email-background" style="width:100%;background:#edf1f7"><tr><td class="email-outer" align="center" style="padding:44px 18px 0">
<!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="email-card" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #dce3ee;border-radius:24px;overflow:hidden"><tr><td class="email-header" bgcolor="#172236" style="padding:32px 40px;background:#172236;border-radius:23px 23px 0 0;border-bottom:3px solid #88a4d0">
<table role="presentation" cellspacing="0" cellpadding="0"><tr><td width="48" style="width:48px;vertical-align:middle"><a href="${site}" style="text-decoration:none"><img src="cid:${EMAIL_BRAND_CID}" width="44" height="44" alt="Auronix O" style="display:block;width:44px;height:44px;background:#ffffff;border-radius:50%"></a></td><td style="padding-left:14px;vertical-align:middle"><a href="${site}" style="text-decoration:none;color:#ffffff"><span class="email-brand-name" style="display:block;font-size:21px;line-height:26px;letter-spacing:2px;font-weight:700;color:#ffffff">AURONIX</span><span class="email-brand-sub" style="display:block;font-size:11px;line-height:20px;letter-spacing:2.5px;color:#c5d1e3">COMMERCE LLC</span></a></td></tr></table>
</td></tr><tr><td class="email-content" style="padding:40px;font-size:16px;line-height:1.8;color:#445168;background:#ffffff"><p class="email-muted" style="margin:0 0 22px;font-size:12px;font-weight:700;line-height:18px;letter-spacing:1.4px;color:#687b96">${emailEscape(input.category || emailCategory(input.title))}</p>${input.body}</td></tr>
<tr><td class="email-footer" style="padding:26px 40px;background:#f5f7fb;border-top:1px solid #e1e7f0;font-size:13px;line-height:1.8;color:#66758c"><p style="margin:0 0 14px">${emailEscape(input.footerNote || "An update about your activity with Auronix Commerce LLC.")}</p>${input.footerHtml || ""}<p style="margin:0"><strong style="color:inherit">Here when you need us.</strong><br><a href="mailto:${support}" style="color:#344b6b;text-decoration:underline">${support}</a></p></td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px"><tr><td align="center" class="email-bottom" style="padding:26px 12px 36px;font-size:12px;line-height:1.9;color:#687b96"><strong style="font-weight:600">Auronix Commerce LLC</strong> &middot; Florida, USA<br><a href="${site}" style="color:inherit;text-decoration:none">Website</a> &nbsp;&middot;&nbsp; <a href="${site}/help" style="color:inherit;text-decoration:none">Help center</a> &nbsp;&middot;&nbsp; <a href="${site}/privacy" style="color:inherit;text-decoration:none">Privacy</a></td></tr></table></td></tr></table></body></html>`;
}

/** A readable fallback for direct HTML mail; never include CSS, scripts or raw markup. */
export function emailPlainText(html: string) {
  return html.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, "").replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, url, label) => `${label} (${url})`).replace(/<br\s*\/?>|<\/(?:p|div|h[1-6]|tr|table)>/gi, "\n").replace(/<[^>]+>/g," ").replace(/&nbsp;|&zwnj;|&#847;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/[ \t]+/g," ").replace(/ *\n */g,"\n").replace(/\n{3,}/g,"\n\n").trim();
}

/** Preserve authored HTML, but supply the same company identity at every delivery boundary. */
export function ensureBrandedEmail(html: string, title: string) {
  if (/data-auronix-email=["']v2["']/.test(html)) return html;
  const content = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] || html.replace(/<!doctype[^>]*>|<\/?(?:html|head)\b[^>]*>/gi, "");
  const styles = html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i)?.[0].match(/<style\b[^>]*>[\s\S]*?<\/style>/gi)?.join("") || "";
  return emailShell({ preheader: title, title, body: `${styles}${/<h1\b/i.test(content) ? "" : `<h1>${emailEscape(title)}</h1>`}${content}` });
}

function paragraphHtml(text: string) {
  // Escape first; only validated HTTPS/HTTP URLs become links. Trailing punctuation stays outside.
  return emailEscape(text).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>").replace(/https?:\/\/[^\s<>]+/g, raw => {
    const match = raw.match(/^(.*?)([.,;!?)]+)?$/)!;
    const url = match[1];
    return `<a href="${url}" style="color:#315c8b;text-decoration:underline;word-break:break-all">${url}</a>${match[2] || ""}`;
  }).replace(/\n/g, "<br>");
}

export function professionalEmailBody(body: string, title: string, name?: string) {
  const code = body.match(/(?:verification|confirmation|security) code (?:is\s*|:\s*)([0-9]{6})\b/i)?.[1];
  const heading = code ? "Verify your email" : title;
  // Turn the first code sentence into the dedicated card; retain all action/expiry instructions.
  const remainder = code ? body.replace(/^Your [^\n.!?]*?(?:verification|confirmation|security) code (?:is\s*|:\s*)[0-9]{6}\.?\s*/i, "") : body;
  return `<h1>${emailEscape(heading)}</h1><p>Hello${name ? ` ${emailEscape(name)}` : ""},</p>${code ? `<p>Use this code to continue your requested Auronix action.</p>${emailCode(code)}` : ""}${remainder.split(/\n\s*\n/).filter(Boolean).map(p=>`<p style="margin:0 0 18px">${paragraphHtml(p)}</p>`).join("")}`;
}
