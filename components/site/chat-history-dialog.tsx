'use client';
import * as Dialog from '@radix-ui/react-dialog';
import {X} from 'lucide-react';
import {AuronixMark} from './auronix-mark';
import {SavedChatList,type SavedConversationSelection} from './saved-chat-list';
export function ChatHistoryDialog({open,onOpenChange,onOpen}:{open:boolean;onOpenChange:(open:boolean)=>void;onOpen:(chat:SavedConversationSelection)=>void}){
 return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal><Dialog.Overlay className="aio-browser-history-overlay"/><Dialog.Content className="aio-browser-history-dialog" data-aio-history><header><AuronixMark/><div><Dialog.Title>Your AIO history</Dialog.Title><Dialog.Description>Open a previous conversation, or return to your fresh chat.</Dialog.Description></div><Dialog.Close aria-label="Close conversation history"><X size={20}/></Dialog.Close></header><SavedChatList onOpen={onOpen}/></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
