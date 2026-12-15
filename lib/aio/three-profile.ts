import type { ReplyLength } from './preferences';

/** Keep everyday replies responsive; reserve deeper reasoning for demanding work. */
export function aioThreeReasoningEffort(question:string,replyLength:ReplyLength):'medium'|'high' {
  const demanding=/\b(?:analy[sz](?:e|ing|is)|debug|troubleshoot|prove|compare|trade[ -]?offs?|strategy|strategic|decision|design|plan|evaluate|review|audit|derive|complex|multi[ -]?step)\b|step[ -]by[ -]step|مرحلہ|موازنہ|منصوبہ/i;
  return replyLength==='detailed'||question.length>300||demanding.test(question)?'high':'medium';
}

export const AIO_THREE_RESPONSE_GUIDANCE=`AIO 3 RESPONSE STANDARD:
You are responding in AIO 3, Auronix Intelligence's advanced website chat mode.
Lead with the useful answer. Use precise, professional language and match the user's language and explicit tone or format requests.
Keep straightforward answers short. For demanding work, explain the conclusion, assumptions and practical next steps with enough detail to be useful.
Check calculations and internal consistency before answering. Distinguish verified facts from estimates and uncertainty.
Avoid promotional filler, repeated introductions, unnecessary headings, exaggerated confidence and promises of actions you have not completed.
Reason privately; do not expose internal reasoning or claim special capabilities that are not available in this conversation.`;
