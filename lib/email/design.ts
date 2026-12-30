import { AURONIX_EMAIL_MARK } from "./brand-mark";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || "https://auronixcommerce.com").replace(/\/+$/, "");
const SUPPORT = process.env.MAIL_SUPPORT_EMAIL || process.env.NEXT_PUBLIC_SUPPORT_EMAIL || process.env.MAIL_FROM || process.env.SMTP_USER || "business@auronixcommerce.com";
export const EMAIL_BRAND_CID = "auronix-brand-o";
export const emailLogoAttachment = () => ({ filename: "auronix-o.png", content: Buffer.from(AURONIX_EMAIL_MARK, "base64"), contentType: "image/png", contentDisposition: "inline" as const, cid: EMAIL_BRAND_CID });
export const emailEscape = (value: unknown) => String(value ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");

export function emailCategory(title: string) {
  if (/code|verif|password|sign.?in|security|invitation|reset/i.test(title)) return "ACCOUNT & SECURITY";
  if (/invoice|payment|credit|balance|billing|receipt/i.test(title)) return "DEVELOPER BILLING";
  if (/application|supplier|seller|document|partnership/i.test(title)) return "PARTNER RELATIONS";
  if (/transcript|conversation|AIO/i.test(title)) return "AIO WORKSPACE";
  if (/support|ticket|issue/i.test(title)) return "AURONIX SUPPORT";
  if (/newsletter|subscri/i.test(title)) return "AURONIX JOURNAL";
  return "COMPANY UPDATE";
}

function emailSafeUrl(value: string) {
  try {
    const url = new URL(value, SITE);
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.href : SITE;
  } catch { return SITE; }
}

// Table layout and inline colors keep actions usable when a client drops the style block.
const table = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';
const ink = "#101c36";
const font = "Arial,Helvetica,sans-serif";
const small = "font-size:11px;line-height:17px;letter-spacing:1.65px;font-weight:700";

export function emailButton(label: string, url: string) {
  return `<table ${table} class="email-button-table" style="margin:26px 0">
    <tr><td bgcolor="#3156d9" style="border-radius:10px;text-align:center;mso-padding-alt:15px 25px">
      <a class="email-button" href="${emailEscape(emailSafeUrl(url))}" style="display:inline-block;padding:15px 25px;border-radius:10px;background:#3156d9;color:#ffffff;font:700 15px/22px ${font};text-decoration:none;mso-padding-alt:0">${emailEscape(label)}&nbsp;&nbsp;<span aria-hidden="true" style="color:#ffffff">&rarr;</span></a>
    </td></tr></table>`;
}

export function emailCode(code: string, note = "YOUR ONE-TIME CODE") {
  return `<table ${table} width="100%" style="width:100%;margin:24px 0;table-layout:fixed">
    <tr><td class="email-code-card" align="center" bgcolor="#eff4ff" style="padding:24px 8px;border:1px solid #c8d7ff;border-radius:14px;color:${ink}">
      <p style="margin:0 0 9px;${small}">${emailEscape(note)}</p>
      <div dir="ltr" class="email-code" style="font:700 42px/1.25 'Courier New',monospace;letter-spacing:8px;padding-left:8px;word-break:break-word">${emailEscape(code)}</div>
      <p style="font-size:13px;line-height:20px;margin:12px 0 0">Enter only on Auronix. Never share this code.</p>
    </td></tr></table>`;
}

export function emailReference(label: string, value: string) {
  return `<div class="email-reference" style="background:#f1f5ff;border-left:3px solid #3156d9;padding:15px 18px;margin:23px 0;color:${ink}"><div style="${small}">${emailEscape(label)}</div><div dir="ltr" style="font:700 18px/1.5 'Courier New',monospace;word-break:break-all;margin-top:5px">${emailEscape(value)}</div></div>`;
}

const mailStyles = `
:root{color-scheme:light dark;supported-color-schemes:light dark}
body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
table{border-collapse:separate;mso-table-lspace:0pt;mso-table-rspace:0pt}
img{border:0;outline:none;text-decoration:none}
a,.email-content,.email-footer{overflow-wrap:anywhere;word-break:break-word}
.email-content h1{font-family:${font}!important;font-size:37px!important;line-height:1.12!important;letter-spacing:-1.5px;font-weight:700!important;color:#10192d;margin:0 0 22px!important}
.email-content h2,.email-content h3,.email-content strong{color:#132039}
.email-content p{margin-top:0}
.email-content a:not(.email-button){color:#2545bb;text-underline-offset:3px}
.email-content img{max-width:100%;height:auto}
.email-content pre{white-space:pre-wrap;overflow-wrap:anywhere}
.email-content table{max-width:100%}
.email-content table[role=table]{table-layout:fixed}
.email-content .email-muted{color:#52617b}
.email-content blockquote{border-color:#849ce9!important}
.email-content :last-child{margin-bottom:0}
@media only screen and (max-width:520px){
 .email-outer{padding:12px 8px 0!important}
 .email-header,.email-content,.email-footer{padding-left:21px!important;padding-right:21px!important}
 .email-header{padding-top:23px!important;padding-bottom:48px!important}
 .email-category{margin-top:16px!important;letter-spacing:1.4px!important}
 .email-content{padding-top:29px!important;padding-bottom:32px!important}
 .email-content h1{font-size:32px!important;letter-spacing:-1px!important}
 .email-brand-name{font-size:18px!important;letter-spacing:.9px!important}
 .email-brand-sub{font-size:9px!important;letter-spacing:1.7px!important}
 .email-code{font-size:30px!important;letter-spacing:4px!important;padding-left:4px!important}
 .email-button-table{width:100%!important}
 .email-button{display:block!important;padding:14px 12px!important}
 .email-bottom{padding:21px 6px 28px!important}
 .email-message{padding:16px!important}
}
@media(prefers-color-scheme:dark){
 body,.email-background{background:#080d18!important}
 .email-card,.email-content{background:#10192b!important;color:#dde6f9!important}
 .email-card,.email-footer,.email-content td,.email-content th{border-color:#32476b!important}
 .email-content h2,.email-content h3,.email-content h4,.email-content h1,.email-content strong{color:#f5f9ff!important}
 .email-content .email-muted,.email-content blockquote,.email-footer,.email-bottom,.email-bottom a{color:#bdcbe5!important}
 .email-content a:not(.email-button),.email-footer a{color:#b9d3ff!important}
 .email-footer,.email-content pre,.email-content code,.email-message{background:#19253b!important;color:#d6e4fb!important}
 .email-code-card,.email-reference{background:#1c2e56!important;color:#e4ecff!important}
 .email-button,.email-button-table td{color:#0d1732!important;background:#b8ceff!important}
 .email-button span{color:#101c36!important}
}`;

export function emailShell(input: { preheader: string; title: string; body: string; footerNote?: string; category?: string; footerHtml?: string }) {
  const support = emailEscape(SUPPORT), site = emailEscape(SITE);
  const category = input.category || emailCategory(input.title);
  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<meta name="format-detection" content="telephone=no,address=no,email=no,date=no">
<meta name="x-apple-disable-message-reformatting">
<title>${emailEscape(input.title)}</title><style>${mailStyles}</style></head>
<body data-auronix-email="v3" class="auronix-orbit" style="margin:0;padding:0;background:#eef1f7;color:#26354d;font-family:${font}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${emailEscape(input.preheader)}&#847; &zwnj; &nbsp;</div>
<table ${table} width="100%" class="email-background" bgcolor="#eef1f7" style="width:100%;table-layout:fixed"><tr><td class="email-outer" align="center" style="padding:36px 16px 0">
<!--[if mso]><table role="presentation" width="608" align="center"><tr><td><![endif]-->
<table ${table} width="100%" class="email-card" bgcolor="#ffffff" style="width:100%;max-width:608px;table-layout:fixed;border:1px solid #d9e0ed;border-radius:16px;overflow:hidden;text-align:left">
<tr><td class="email-header" bgcolor="#081324" background="${site}/cinema/mail.jpg" style="background:#081324 url('${site}/cinema/mail.jpg') center bottom/cover no-repeat;padding:30px 40px 46px;border-radius:15px 15px 0 0">
<table ${table} width="100%"><tr>
<td width="39" valign="middle"><a href="${site}"><img src="cid:${EMAIL_BRAND_CID}" alt="" width="39" height="39" style="display:block;width:39px;height:39px;background:#fff;border-radius:50%"></a></td>
<td valign="middle" style="padding-left:12px;font-family:${font}"><a href="${site}" style="text-decoration:none;color:#fff">
<span class="email-brand-name" style="display:block;font-size:20px;line-height:23px;letter-spacing:1px;font-weight:700;color:#fff">AURONIX</span>
<span class="email-brand-sub" style="display:block;font-size:10px;line-height:16px;letter-spacing:2.2px;color:#dbe6ff">COMMERCE LLC</span></a></td>
</tr></table>
<p class="email-category" style="margin:33px 0 0;${small};letter-spacing:2px;color:#ffffff">${emailEscape(category)}</p>
</td></tr>
<tr><td class="email-content" align="left" bgcolor="#ffffff" style="background:#ffffff;color:#34415b;padding:38px 40px 40px;font:16px/1.65 ${font};word-wrap:break-word">

${input.body}
</td></tr>
<tr><td class="email-footer" align="left" bgcolor="#f6f8fc" style="background:#f6f8fc;padding:23px 40px 26px;border-top:1px solid #dae2ef;border-radius:0 0 15px 15px;font:14px/1.6 ${font};color:#45546d;word-wrap:break-word">
<p style="margin:0 0 12px">${emailEscape(input.footerNote || "An update about your activity with Auronix Commerce LLC.")}</p>${input.footerHtml || ""}
<p style="margin:0">Need help? <a href="mailto:${support}" style="color:#2348bc;font-weight:700;text-decoration:underline">${support}</a></p>
</td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
<table ${table} width="100%" style="max-width:608px"><tr><td align="center" class="email-bottom" style="padding:24px 10px 34px;font:12px/1.9 ${font};color:#506078">
<strong>Auronix Commerce LLC</strong> &middot; Florida, USA<br>
<a href="${site}" style="color:inherit;text-decoration:underline">Website</a> &nbsp;&middot;&nbsp; <a href="${site}/help" style="color:inherit;text-decoration:underline">Help center</a> &nbsp;&middot;&nbsp; <a href="${site}/privacy" style="color:inherit;text-decoration:underline">Privacy</a>
</td></tr></table></td></tr></table></body></html>`;
}

/** A readable fallback for direct HTML mail; never include CSS, scripts or raw markup. */
export function emailPlainText(html: string) {
  return html.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, "").replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, url, label) => `${label} (${url})`).replace(/<br\s*\/?>|<\/(?:p|div|h[1-6]|tr|table)>/gi, "\n").replace(/<[^>]+>/g," ").replace(/&nbsp;|&zwnj;|&#847;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/[ \t]+/g," ").replace(/ *\n */g,"\n").replace(/\n{3,}/g,"\n\n").trim();
}

/** Preserve authored HTML, but supply the same company identity at every delivery boundary. */
export function ensureBrandedEmail(html: string, title: string) {
  if (/data-auronix-email=["']v[23]["']/.test(html)) return html;
  const content = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] || html.replace(/<!doctype[^>]*>|<\/?(?:html|head)\b[^>]*>/gi, "");
  const styles = html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i)?.[0].match(/<style\b[^>]*>[\s\S]*?<\/style>/gi)?.join("") || "";
  return emailShell({ preheader: title, title, body: `${styles}${/<h1\b/i.test(content) ? "" : `<h1>${emailEscape(title)}</h1>`}${content}` });
}

function paragraphHtml(text: string) {
  // Escape first; only validated HTTPS/HTTP URLs become links. Trailing punctuation stays outside.
  return emailEscape(text).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>").replace(/https?:\/\/[^\s<>]+/g, raw => {
    const match = raw.match(/^(.*?)([.,;!?)]+)?$/)!;
    const url = match[1];
    return `<a href="${url}" style="color:#2545bb;text-decoration:underline;word-break:break-all">${url}</a>${match[2] || ""}`;
  }).replace(/\n/g, "<br>");
}

export function professionalEmailBody(body: string, title: string, name?: string) {
  const code = body.match(/(?:verification|confirmation|security) code\s*(?:is\s*|:\s*)([0-9]{6})\b/i)?.[1];
  const heading = code ? "Verify your email" : title;
  // Turn the first code sentence into the dedicated card; retain all action/expiry instructions.
  const remainder = code ? body.replace(/^Your [^\n.!?]*?(?:verification|confirmation|security) code\s*(?:is\s*|:\s*)[0-9]{6}\.?\s*/i, "") : body;
  return `<h1>${emailEscape(heading)}</h1><p>Hello${name ? ` ${emailEscape(name)}` : ""},</p>${code ? `<p>Use this code to continue your requested Auronix action.</p>${emailCode(code)}` : ""}${remainder.split(/\n\s*\n/).filter(Boolean).map(p=>`<p style="margin:0 0 18px">${paragraphHtml(p)}</p>`).join("")}`;
}
