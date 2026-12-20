import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
export const runtime = 'nodejs';
export const alt = 'Kesar Lane, an Auronix Commerce retail brand for everyday car essentials and practical tools in Pakistan';
export const size = {width:1200,height:630};
export const contentType = 'image/png';
export default async function Image() {
  const [wordmark,toolkit] = await Promise.all(['wordmark.jpg','toolkit-640.jpg'].map(file=>readFile(path.join(process.cwd(),'public/brands/kesar-lane',file))));
  return new ImageResponse(<div style={{display:'flex',width:'100%',height:'100%',background:'#f6eddf',color:'#392315',padding:60,alignItems:'center',gap:55}}>
    <div style={{display:'flex',flexDirection:'column',width:590}}><div style={{display:'flex',fontSize:18,letterSpacing:2,color:'#92350f',marginBottom:35}}>A RETAIL BRAND BY AURONIX COMMERCE</div>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`data:image/jpeg;base64,${wordmark.toString('base64')}`} width={460} height={60} alt="Kesar Lane"/><div style={{display:'flex',fontSize:66,lineHeight:1.05,letterSpacing:-3,marginTop:35}}>Everyday car essentials.</div><div style={{display:'flex',fontSize:24,color:'#6b5142',marginTop:28}}>Practical tools. For shoppers in Pakistan.</div></div>
    <div style={{display:'flex',background:'#fff',borderRadius:22,padding:12,width:420,height:420}}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`data:image/jpeg;base64,${toolkit.toString('base64')}`} width={396} height={396} alt="46-Piece Repair Toolkit"/></div>
  </div>,size);
}
