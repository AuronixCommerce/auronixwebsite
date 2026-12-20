/** Normalize presentation-only Unicode characters without replacing language content. */
export function normalizePdfText(text:string):string{
 return text.normalize('NFC')
  .replace(/\r\n?|[\u2028\u2029]/g,'\n')
  .replace(/[\t\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]/g,' ')
  .replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufe00-\ufe0f\ufeff]/g,'')
  .replace(/[\u2010-\u2015]/g,'-')
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g,'');
}
