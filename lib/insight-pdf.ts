import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, PDFName, PDFString, rgb, type PDFFont } from 'pdf-lib';
import type { BlogPost } from './types';
import charts from './insight-charts.json';

const ink = rgb(.045,.099,.19), text = rgb(.105,.163,.247), muted = rgb(.30,.38,.49);
const navy = rgb(.045,.115,.24), blue = rgb(.135,.30,.73), rule = rgb(.83,.87,.92);
const ice = rgb(.68,.84,1), white = rgb(1,1,1), mint = rgb(.48,.88,.82);
const W = 595.28, H = 841.89, left = 44, width = W - 2*left, right = W-left;
const dateFmt = new Intl.DateTimeFormat('en-US', {year:'numeric', month:'long', day:'numeric', timeZone:'UTC'});

function wrap(value: string, font: PDFFont, size: number, limit: number) {
  const rows: string[] = [];
  let line = '';
  for (const word of value.trim().split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (font.widthOfTextAtSize(next, size) <= limit) { line = next; continue; }
    if (line) rows.push(line);
    line = '';
    for (const letter of Array.from(word)) {
      if (line && font.widthOfTextAtSize(line + letter, size) > limit) {
        rows.push(line);
        line = '';
      }
      line += letter;
    }
  }
  if (line) rows.push(line);
  return rows;
}

export async function insightPdf(post: BlogPost) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font = async (weight: number) => doc.embedFont(
    await readFile(join(process.cwd(), 'public', 'fonts', 'manrope-' + weight + '.ttf')),
    { subset: true }
  );
  const [regular, bold] = await Promise.all([font(400), font(700)]);
  const author = post.author || 'Auronix Commerce LLC';
  const url = 'https://auronixcommerce.com/blog/' + encodeURIComponent(post.slug);
  doc.setTitle(post.title);
  doc.setAuthor(author);
  doc.setSubject(post.summary);
  doc.setCreator('Auronix Commerce LLC');
  doc.setLanguage('en-US');

  let page = doc.addPage([W,H]);
  function write(value:string, x:number, top:number, size:number, face=regular, color=text, align:'left'|'right'|'center'='left') {
    const shift = align === 'left' ? 0 : face.widthOfTextAtSize(value, size) / (align === 'right' ? 1 : 2);
    page.drawText(value, { x: x-shift, y: H-top, size, font:face, color });
  }
  function block(x:number, top:number, w:number, h:number, color:ReturnType<typeof rgb>) {
    page.drawRectangle({ x, y:H-top-h, width:w, height:h, color });
  }
  function masthead() {
    page.drawCircle({x:left+8, y:H-40, size:8.3, color:ink});
    page.drawCircle({x:left+8, y:H-40, size:4.7, color:white});
    write('AURONIX', left+23,44,11,bold,ink);
    write('COMMERCE LLC', left+80,44,8,regular,muted);
    write('I N S I G H T S',right,44,9,bold,blue,'right');
    block(left,60,width,.8,rule);
  }
  masthead();

  // Draw trusted chart data as selectable text and vector geometry, without
  // requesting an external URL or executing SVG from the CMS.
  const chart = charts[post.image as keyof typeof charts];
  function diagram(top:number) {
    const { kind, stat, label, caption, values } = chart;
    block(left,top,width,102,navy);
    write('WORKED EXAMPLE',left+16,top+20,8,bold,ice);
    write(stat,left+16,top+52,25,bold,white);
    wrap(label,regular,10.2,191).forEach((s,i)=>write(s,left+16,top+70+13*i,10.2,regular,white));
    const origin=left+223, span=width-242;
    write(caption,origin,top+20,9.8,bold,white);
    if (kind === 'units') {
      const cols = Math.max(...values.map(x=>Number(x[0])));
      const rows = Math.min(...values.map(x=>Number(x[0])));
      const dx = Math.min(44, span/cols), dy = Math.min(41, 54/rows);
      for (let j=0; j<rows; j++) for (let i=0; i<cols; i++) {
        const x = origin+i*dx, y=top+32+dy*j;
        block(x,y,dx-3,dy-2,j%2 ? mint : ice);
        if (dy>13) block(x+dx*.39,y,dx*.15,dy*.3,navy);
      }
    } else if (kind === 'steps') {
      block(origin,top+60,span,.8,ice);
      values.forEach(([k,v],i)=>{
        const x = origin+(i+.5)*span/values.length;
        page.drawCircle({x,y:H-top-60,size:3,color:mint});
        write(v,x,top+48,11,bold,white,'center');
        write(k,x,top+80,9,regular,ice,'center');
      });
    } else {
      const max = Math.max(...values.map(x=>Number(x[1])));
      values.forEach(([k,v],i)=>{
        const y=top+(values.length === 3 ? 40+21*i : 45+28*i);
        write(k,origin,y,9,regular,white);
        block(origin+67,y-7,span-107,6,rgb(.17,.27,.42));
        block(origin+67,y-7,(span-107)*Number(v)/max,6,i===0 ? mint : ice);
        write(v,right-19,y,9,bold,white,'right');
      });
    }
  }

  const limit = H-68;
  let y = 82;
  function turn() {
    page = doc.addPage([W,H]);
    masthead();
    y = 81;
  }
  const date = post.publishedAt ? dateFmt.format(post.publishedAt) : '';
  const category = (post.category || 'Insights').toUpperCase();
  for (const row of wrap(category, bold,9,width-143)) {
    if (y > limit) turn();
    write(row,left,y,9,bold,blue);
    y += 12;
  }
  write(date,right,82,9,regular,muted,'right');
  y += 16;
  const titleSize = post.title.length > 70 ? 23 : 26;
  for (const row of wrap(post.title,bold,titleSize,width)) {
    if (y > limit) turn();
    write(row,left,y,titleSize,bold,ink);
    y += titleSize*1.18;
  }
  y -= 6;
  for (const row of wrap(post.summary,regular,11.5,width)) {
    if (y > limit) turn();
    write(row,left,y,11.5,regular,muted);
    y += 16;
  }
  if (chart && Array.isArray(chart.values)) {
    if (y+110 > limit) turn();
    diagram(y+3);
    y += 119;
  }
  y += 8;
  const paragraphs = post.content.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  function layout(size:number) {
    return paragraphs.map(p=>{
      const heading = p.startsWith('## ');
      const face = heading ? bold : regular;
      const pt = heading ? size+3.4 : size;
      return { heading, face, pt, lines:wrap(heading ? p.slice(3) : p, face, pt, width), step:pt*1.39 };
    });
  }
  // Fit shorter field notes on a single sheet, but paginate longer entries.
  let body = layout(11.5);
  for (const size of [11,10.5,10]) {
    const needed = body.reduce((n,b)=>n+b.lines.length*b.step+(b.heading?10:7),0);
    if (needed+y <= limit+12) break;
    body = layout(size);
  }
  for (const part of body) {
    if (part.heading) y += 6;
    const need = part.heading ? part.lines.length*part.step+26 : Math.min(2,part.lines.length)*part.step;
    if (y+need > limit+12) turn();
    for (const row of part.lines) {
      if (y > limit) turn();
      write(row,left,y,part.pt,part.face,part.heading ? ink : text);
      y += part.step;
    }
    y += part.heading ? 4 : 7;
  }
  doc.getPages().forEach((p,i)=>{
    page=p;
    block(left,H-52,width,.8,rule);
    write('Read online at auronixcommerce.com',left,H-31,9,bold,blue);
    write(String(i+1)+' / '+doc.getPageCount(),right,H-31,9,regular,muted,'right');
    const link=doc.context.obj({
      Type:'Annot', Subtype:'Link', Rect:[left,25,left+174,43], Border:[0,0,0],
      A:{ Type:'Action', S:'URI', URI:PDFString.of(url) },
    });
    p.node.set(PDFName.of('Annots'),doc.context.obj([doc.context.register(link)]));
  });
  return doc.save();
}
