import type { AioSource } from './types';

// A model may wrap the citation label twice, or wrap an entire Markdown
// link in another link. Keep code examples and ordinary links untouched.
function outsideCode(text: string, edit: (part: string) => string) {
  return text.split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/g)
    .map((part, index) => index % 2 ? part : edit(part)).join('');
}

function flatten(part: string) {
  return part
    .replace(/\[\[(\d+)\]\((https?:\/\/[^\s()|]+)\)\]\(https?:\/\/[^\s()|]+\)/gi, '[$1]($2)')
    .replace(/\[\[(\d+)\]\](?=\(https?:\/\/)/gi, '[$1]')
    .replace(/\[(\d+)\]\s+\((https?:\/\/[^\s()|]+)\)/gi, '[$1]($2)');
}

export function cleanWebCitations(text: string) {
  return text.includes(']') && text.includes('http') ? outsideCode(text, flatten) : text;
}

export function linkWebCitations(text: string, sources: AioSource[]) {
  const urls = new Map<string,string>();
  for (const {id,url} of sources) {
    if (id.startsWith('web:') && url && /^https?:\/\//i.test(url)) {
      urls.set(id.slice(4), url.replace(/[()|]/g, ch => '%' + ch.charCodeAt(0).toString(16)));
    }
  }
  return outsideCode(text, part => flatten(part).replace(
    /(?:\[(\d+)\]|【(\d+)(?:†[^】]*)?】)(?:\((?:[^()\r\n|]|\([^()\r\n|]*\))*\))?/g,
    (match, a, b) => {
      const id = a || b;
      const url = urls.get(id);
      return url ? `[${id}](${url})` : match;
    }
  ));
}
