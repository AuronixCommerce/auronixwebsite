/** Resolve current and legacy deployment names without exposing credentials in health responses. */
export function smtpCredentials() {
  return {
    user: (process.env.SMTP_USER || process.env.SMTP_EMAIL || "").trim(),
    password: process.env.SMTP_PASSWORD || process.env.SMTP_PASS || process.env.SMTP_APP_PASSWORD || "",
  };
}

export function imapCredentials() {
  const smtp = smtpCredentials();
  return {
    user: (process.env.IMAP_USER || smtp.user).trim(),
    password: process.env.IMAP_PASSWORD || smtp.password,
  };
}

/** Names only: match the existing resolution order without exposing any secret value. */
export function imapCredentialSources() {
  return {
    user: process.env.IMAP_USER?'IMAP_USER':process.env.SMTP_USER?'SMTP_USER':process.env.SMTP_EMAIL?'SMTP_EMAIL':'missing',
    password: process.env.IMAP_PASSWORD?'IMAP_PASSWORD':process.env.SMTP_PASSWORD?'SMTP_PASSWORD':process.env.SMTP_PASS?'SMTP_PASS':process.env.SMTP_APP_PASSWORD?'SMTP_APP_PASSWORD':'missing',
  };
}
