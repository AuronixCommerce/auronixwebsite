/** Public contact facts, verified against the company contact and support pages. */
export const AURONIX_PUBLIC_EMAIL = 'business@auronixcommerce.com';
export const AURONIX_CONTACT_URL = 'https://auronixcommerce.com/contact';
export const AURONIX_SUPPORT_URL = 'https://auronixcommerce.com/support/contact';
export const AURONIX_CONTACT_FACTS = `The published general business email is ${AURONIX_PUBLIC_EMAIL} (${AURONIX_CONTACT_URL}). For account, application or technical support, use the support form at ${AURONIX_SUPPORT_URL}. No other Auronix-domain mailbox or personal staff address is verified by this contact directory. Do not infer addresses or employee identities from names or initials; ask for the full name or role when ambiguous. Never promise that a message will be forwarded, assigned to a named person or answered by them without a verified action result.`;

export function shouldGroundContactAdvice(question: string) {
  return /\b(?:contact|reach|phone\s+number|speak\s+(?:to|with)|talk\s+(?:to|with)|staff|employee|representative|mailbox)\b/i.test(question) || /\b(?:e-?mail\s+(?:address|of|for|to|is)|(?:your|official|business|support|company|auronix)\s+e-?mail|(?:what|which|who|how|where)\b[^.!?]{0,40}\be-?mail)\b/i.test(question) && !/\b(?:verif(?:y|ication)|reset|sign[ -]?in|login)\b/i.test(question);
}

export function hasUnverifiedAuronixMailbox(text: string) {
  const addresses = text.match(/[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[A-Z0-9-]+\.)*auronixcommerce\.com\b/gi) || [];
  return addresses.some(address => address.toLowerCase() !== AURONIX_PUBLIC_EMAIL);
}

export function groundContactReply(answer: string) {
  const unsupportedRouting = /\b(?:will|shall|can|guarantee(?:s)?)\s+(?:forward|route|direct|assign|ensure|connect)\b[^.!?\n]{0,180}\b(?:person|team member|employee|representative|individual|right team|specific contact|appropriate person)\b/i.test(answer);
  if (!hasUnverifiedAuronixMailbox(answer) && !unsupportedRouting) return answer;
  return `I can’t verify that direct email address or any specific person’s mailbox. The published business email is **${AURONIX_PUBLIC_EMAIL}**. For account, application or technical help, use the [official support form](${AURONIX_SUPPORT_URL}). For business inquiries, use the [contact page](${AURONIX_CONTACT_URL}). If you are trying to reach a specific person, could you share their full name or role? I cannot confirm routing to a named person.`;
}

/** Preserve historical copies verbatim; distinguish the correction from AI text. */
export function contactCopyNotice(text: string) {
  return hasUnverifiedAuronixMailbox(text)
    ? `Contact information note: The copied text contains an unverified Auronix email address. The published business email is ${AURONIX_PUBLIC_EMAIL}. For support, use ${AURONIX_SUPPORT_URL}. Routing to a particular person is not confirmed.`
    : '';
}
