"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, BookOpen, Code2, History, LifeBuoy, Plus, Search, Store, X } from "lucide-react";
import { AIChat } from "./ai-chat";
import { SavedChatList,type SavedConversationSelection } from "./saved-chat-list";
import { AuronixMark } from "./auronix-mark";
import { ThemeToggle } from "./theme-toggle";
import { SelectionActions } from "./selection-actions";
import { openSearch, SearchField, SearchHost } from "@/components/design/search-trigger";
import { AIO_SELECTION_EVENT, type AioSelectionRequest } from "@/lib/aio-selection";

type SavedConversation = SavedConversationSelection;

export function AioChatWorkspace() {
  const pendingSearch = useRef(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [savedConversation, setSavedConversation] = useState<SavedConversation | null>(null);
  const [selectionRequest, setSelectionRequest] = useState<AioSelectionRequest | null>(null);
  const openConversation = useCallback((chat: SavedConversation) => {
    setSavedConversation(chat);
    setHistoryOpen(false);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 900px)");
    const update = () => { setMobile(media.matches); if (!media.matches) setHistoryOpen(false); };
    update();
    media.addEventListener("change", update);
    const select = (event: Event) => {
      const request = (event as CustomEvent<AioSelectionRequest>).detail;
      if (request?.prompt) setSelectionRequest(request);
    };
    window.addEventListener(AIO_SELECTION_EVENT, select);
    return () => {
      media.removeEventListener("change", update);
      window.removeEventListener(AIO_SELECTION_EVENT, select);
    };
  }, []);

  const sidebar = <>
    <div className="aio-workspace-sidebar-heading">
      <Link href="/aio" className="aio-workspace-brand" aria-label="About AIO">
        <AuronixMark /><span>AIO<small>BY AURONIX</small></span>
      </Link>
      {mobile && <Dialog.Close className="aio-history-close" aria-label="Close chat history"><X size={20}/></Dialog.Close>}
    </div>
    <button type="button" className="aio-workspace-new" onClick={() => {
      window.dispatchEvent(new Event("aio-workspace-start"));
      setHistoryOpen(false);
    }}><Plus size={18}/>New conversation</button>
    {!mobile&&<button type="button" className="aio-workspace-history-button" aria-expanded={historyOpen} onClick={()=>setHistoryOpen(value=>!value)}><History size={18}/>History</button>}
    {(mobile||historyOpen)&&<SavedChatList onOpen={openConversation}/>}
    <div className="aio-workspace-explore">
      <span>EXPLORE AURONIX</span>
      {mobile ? <button className="ac-search-field" type="button" onClick={() => {
        pendingSearch.current = true;
        setHistoryOpen(false);
      }}><Search size={17}/>Search the website</button> : <SearchField label="Search the website"/>}
      <nav aria-label="Explore Auronix">
        <Link href="/aio"><BookOpen size={18}/>About AIO</Link>
        <Link href="/aio/developers"><Code2 size={18}/>AIO for Developers</Link>
        <Link href="/support"><LifeBuoy size={18}/>Support center</Link>
        <Link href="/amazon-store"><Store size={18}/>Auronix on Amazon</Link>
      </nav>
    </div>
    <div className="aio-workspace-bottom">
      <ThemeToggle showLabel/>
      <Link href="/"><ArrowLeft size={16}/>Back to Auronix</Link>
      <p>Your workspace for answers and next steps. Check important details before acting.</p>
    </div>
  </>;

  return <div className="aio-workspace">
    <a href="#main-content" className="ac-skip">Skip to chat</a>
    {!mobile && <aside className="aio-workspace-sidebar" data-history-open={historyOpen} aria-label="AIO workspace navigation">{sidebar}</aside>}
    {mobile && <Dialog.Root open={historyOpen} onOpenChange={setHistoryOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="aio-history-overlay"/>
        <Dialog.Content className="aio-workspace-sidebar aio-history-drawer" data-history-open="true" data-aio-history onCloseAutoFocus={() => {
          if (pendingSearch.current) {
            pendingSearch.current = false;
            requestAnimationFrame(() => openSearch());
          }
        }} aria-describedby="aio-history-description">
          <Dialog.Title className="sr-only">Chat history and workspace</Dialog.Title>
          <Dialog.Description id="aio-history-description" className="sr-only">Open saved conversations, start a new chat, or explore Auronix.</Dialog.Description>
          {sidebar}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>}
    <main id="main-content" tabIndex={-1} className="aio-workspace-main">
      <AIChat savedConversation={savedConversation} initiallyOpen presentation="page" onOpenHistory={() => setHistoryOpen(true)} selectionRequest={selectionRequest}/>
    </main>
    <SearchHost/>
    <SelectionActions/>
  </div>;
}
