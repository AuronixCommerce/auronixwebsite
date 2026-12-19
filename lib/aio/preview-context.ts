import type {AioChatMessage} from './types';
type Turn={role:'user'|'assistant';content:string;state:string;truncated?:boolean};
/** Preserve completed partial answers so a user-requested continuation has its actual context. */
export function previewConversationContext(turns:Turn[]):AioChatMessage[]{
 const messages:AioChatMessage[]=[];
 for(let index=0;index<turns.length-1;index++){
  const question=turns[index],answer=turns[index+1];
  if(question.role==='user'&&answer.role==='assistant'&&answer.state==='complete'&&answer.content.trim())messages.push({role:'user',content:question.content.slice(0,6000)},{role:'assistant',content:answer.truncated?answer.content.slice(-1800):answer.content.slice(0,6000)});
 }
 return messages.slice(-16);
}
