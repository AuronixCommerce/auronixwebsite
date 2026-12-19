'use client';
import {useState} from 'react';
import {Download,FileText,Sheet,Check} from 'lucide-react';
import {FILE_FORMATS,FILE_TYPES,MAX_FILE_BYTES,type AioGeneratedFile} from '@/lib/aio/files/schema';
import './aio-file-card.css';
export function AioFileCard({file}:{file:AioGeneratedFile}){
 const [downloaded,setDownloaded]=useState(false),[error,setError]=useState('');
 function download(){try{const type=FILE_TYPES[file.format];if(!FILE_FORMATS.includes(file.format)||!type||file.mime!==type.mime||file.size<1||file.size>MAX_FILE_BYTES||file.base64.length>Math.ceil(MAX_FILE_BYTES/3)*4+4)throw Error();const binary=atob(file.base64);if(binary.length!==file.size)throw Error();const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));const url=URL.createObjectURL(new Blob([bytes],{type:type.mime}));const link=document.createElement('a');link.href=url;link.download=file.name.replace(/[^a-zA-Z0-9_.-]/g,'-');document.body.appendChild(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),60000);setDownloaded(true);setError('');}catch{setError('The download could not be prepared. Please regenerate the file.');}}
 const Icon=file.format==='xlsx'||file.format==='csv'?Sheet:FileText;
 return <div className="aio-file-card"><span className="aio-file-icon"><Icon size={23}/></span><div><strong>{file.name}</strong><span>{FILE_TYPES[file.format]?.label||'Generated file'} · {Math.max(1,Math.ceil(file.size/1024))} KB</span><p>{file.description}</p></div><button type="button" onClick={download} aria-label={`Download ${file.name}`}>{downloaded?<Check size={17}/>:<Download size={17}/>}<span>{downloaded?'Download again':'Download'}</span></button><small>Download before leaving or refreshing. Files are not retained in chat history.</small>{error&&<p role="alert">{error}</p>}</div>;
}
