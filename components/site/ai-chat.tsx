"use client";
import { AioThemeToggle } from "./aio-theme-toggle";
import { revealAioWords } from '@/lib/aio/reveal-stream';
import {AioModelPicker} from './aio-model-picker';
import {AioFileCard} from './aio-file-card';
import {FILE_TYPES,type AioFileFormat,type AioGeneratedFile} from '@/lib/aio/files/schema';
import {onAuthStateChanged} from 'firebase/auth';
import {ChatHistoryDialog} from './chat-history-dialog';
import {followChatScroll} from '@/lib/aio/scroll';
import type {SavedConversationSelection} from './saved-chat-list';
import {BROWSER_HISTORY_EVENT,LEGACY_CHAT_STORAGE_KEY,activeBrowserConversation,freshBrowserConversation,rememberBrowserConversation,forgetBrowserConversation,clearBrowserConversations,migrateLegacyBrowserConversations} from '@/lib/aio/browser-history';
import { VerificationCode } from "@/components/ui/verification-code";
import { CustomerActionSecurity } from "./customer-action-security";
import { CustomerActionPanel,type CustomerActionSelection } from './customer-action-panel';
import { isCustomerActionKind,type CustomerActionKind,CUSTOMER_ACTIONS } from '@/lib/aio/customer-actions';
import { availableAioModels, normalizeAioModelId } from "@/lib/aio/models";
import {useAioLaunchState, AioLaunchStrip} from "./aio-launch";
import { AIMessageContent } from "./ai-message-content";
import { AIOWebSearchActivity } from "./ai-search-activity";
import { DeveloperLogo } from "@/components/developers/brand";
import { isDeveloperTopic } from "@/lib/aio/developer-brand";
import {
  CHAT_PREFERENCES_KEY,
  DEFAULT_CHAT_PREFERENCES,
  normalizeChatPreferences,
  currentChatContext,
  type ChatPreferences,
} from "@/lib/aio/preferences";
import { normalizeVerificationCode } from "@/lib/aio/verification-code";
import { paceAioEvents } from "@/lib/aio/pace";
import { readAioStream } from "@/lib/aio/stream";
import { userFacingError } from "@/lib/user-facing-error";
import { Spinner } from "@/components/design/primitives";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Compass,
  LifeBuoy,
  Sparkles,
  History,
  MoreHorizontal,
  Volume2,
  Smile,
  ArrowUp,
  ChevronDown,
  Copy,
  ExternalLink,
  Settings2,
  Maximize2,
  Minimize2,
  Check,
  ArrowDown,
  Download,
  Mail,
  ShieldCheck,
  Plus,
  RefreshCw,
  Ticket,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuCheckboxItem } from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AuronixMark } from "@/components/site/auronix-mark";
import type { AioSelectionRequest } from "@/lib/aio-selection";
import { auth } from "@/lib/firebase";
import type { AioAction, AioSource, AioStreamEvent } from "@/lib/aio/types";
import { TICKET_CATEGORIES } from "@/lib/constants";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Role = "user" | "assistant";

type ChatMessage = {
  id: string;
  role: Role;
  content: string;
  truncated?: boolean;
  answerSource?: "premade" | "auronix" | "general";
  sources?: AioSource[];
  actions?: AioAction[];
  requestId?: string;
  interrupted?: boolean;
  sessionBoundary?: boolean;
  endedAt?: number;
  pinned?: boolean;
  customerAction?:CustomerActionKind;
  file?:AioGeneratedFile;
  fileRequest?:AioFileFormat;
  webSearch?:Extract<AioStreamEvent,{type:"web_search"}>;
};

type TicketStep =
  | "idle"
  | "name"
  | "email"
  | "category"
  | "subject"
  | "message"
  | "confirm"
  | "creating";
type TicketDraft = {
  name: string;
  email: string;
  category: string;
  subject: string;
  message: string;
};

const EMPTY_TICKET: TicketDraft = {
  name: "",
  email: "",
  category: "",
  subject: "",
  message: "",
};
const TICKET_INTENT =
  /\b(create|open|submit|raise|make)\b.{0,24}\b(ticket|support request)\b/i;

const CHAT_STORAGE_KEY = LEGACY_CHAT_STORAGE_KEY;

const QUICK_QUESTIONS = [
  "What does Auronix Commerce do?",
  "How can I become a supplier?",
  "How can I become a seller?",
  "What is the seller application process?",
  "How can I contact Auronix?",
  "Can you explain your marketplace expertise?",
  "Where can I explore Auronix product selections?",
  "How does the Auronix Amazon affiliate shop work?",
  "Where can I find seller troubleshooting guides?",
  "How do I resume a saved seller application?",
  "What partnership opportunities are available?",
  "Where can I read Auronix policies?",
  "Is there any scheduled maintenance?",
];

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function AIChat({
  initiallyOpen = false,
  presentation = "popup",
  selectionRequest = null,
  savedConversation = null,
  onOpenHistory,
}: {
  initiallyOpen?: boolean;
  presentation?: "popup" | "page";
  selectionRequest?: AioSelectionRequest | null;
  savedConversation?: SavedConversationSelection | null;
  onOpenHistory?: () => void;
} = {}) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [selectedContext, setSelectedContext] = useState("");
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [transcriptSecurityToken, setTranscriptSecurityToken] = useState("");
  const [transcriptSecurityReset, setTranscriptSecurityReset] = useState(0);
  const [transcriptEmail, setTranscriptEmail] = useState("");
  const [transcriptCode, setTranscriptCode] = useState("");
  const [transcriptChallenge, setTranscriptChallenge] = useState("");
  const [transcriptBusy, setTranscriptBusy] = useState(false);
  const [transcriptNotice, setTranscriptNotice] = useState("");
  const [transcriptSent, setTranscriptSent] = useState(false);
  const [customerAction,setCustomerAction]=useState<CustomerActionSelection|null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [preferences, setPreferences] = useState<ChatPreferences>(
    DEFAULT_CHAT_PREFERENCES,
  );
  const launched=useAioLaunchState();
  const AIO_MODELS=availableAioModels(launched);
  useEffect(()=>{if(launched)setPreferences(current=>current.model==='aio-one'?{...current,model:'aio-3'}:current);},[launched]);
  const [copiedId, setCopiedId] = useState("");
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [stickToBottom, setStickToBottom] = useState(true);
  const [retryMessages, setRetryMessages] = useState<ChatMessage[] | null>(
    null,
  );
  const feedbackPending = useRef(new Set<string>());
  const requestVersion = useRef(0);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>();
  const [open, setOpen] = useState(presentation === "page" || initiallyOpen);
  const windowRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const viewport = window.visualViewport;
    const root = document.documentElement;
    const resize = () => {
      root.style.setProperty(
        "--ac-chat-viewport-height",
        `${viewport?.height ?? window.innerHeight}px`,
      );
      root.style.setProperty(
        "--ac-chat-viewport-top",
        `${viewport?.offsetTop ?? 0}px`,
      );
      if(windowRef.current)windowRef.current.dataset.keyboard=String(Boolean(viewport&&window.innerHeight-viewport.height>120));
      const messages=windowRef.current?.querySelector<HTMLElement>('.aio-messages[data-follow-output=true]');
      if(messages)messages.scrollTo({top:messages.scrollHeight,behavior:'auto'});
    };
    resize();
    viewport?.addEventListener('resize',resize);viewport?.addEventListener('scroll',resize);window.addEventListener('resize',resize);
    return()=>{viewport?.removeEventListener('resize',resize);viewport?.removeEventListener('scroll',resize);window.removeEventListener('resize',resize);root.style.removeProperty('--ac-chat-viewport-height');root.style.removeProperty('--ac-chat-viewport-top');};
  },[open,presentation]);

  useEffect(()=>{
    if(!open)return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // Let the active menu consume Escape before considering the chat window.
        if (document.querySelector('.aio-chat-menu[data-state="open"]')) return;
        if (document.querySelector('[role="alertdialog"], [data-aio-history], [data-aio-model-panel]')) return;
        if (customerAction || transcriptBusy) return;
        if (transcriptOpen) setTranscriptOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else if (presentation !== "page") setOpen(false);
      }
    };
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("keydown", escape);
    };
  }, [open, settingsOpen, transcriptOpen, transcriptBusy, customerAction, presentation]);

  useEffect(() => {
    if (!open || presentation === "page") return;
    const previous = document.activeElement as HTMLElement | null;
    // Focus the panel, not the input: opening chat should not summon the phone keyboard.
    const frame = requestAnimationFrame(() => windowRef.current?.focus({ preventScroll: true }));
    const phone = window.matchMedia("(max-width: 760px)");
    const oldOverflow = document.body.style.overflow;
    const lock = () => { document.body.style.overflow = phone.matches ? "hidden" : oldOverflow; };
    lock();
    phone.addEventListener("change", lock);
    return () => {
      cancelAnimationFrame(frame);
      phone.removeEventListener("change", lock);
      document.body.style.overflow = oldOverflow;
      requestAnimationFrame(() => {
        const target = previous?.isConnected ? previous : document.querySelector<HTMLElement>('.aio-launcher');
        target?.focus({ preventScroll: true });
      });
    };
  }, [open, presentation]);

  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [input, setInput] = useState("");
  useEffect(() => {
    // Ctrl or Command + / jumps to the message box.
    const focusComposer = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "/" && inputRef.current) {
        event.preventDefault();
        inputRef.current.focus();
      }
    };
    window.addEventListener("keydown", focusComposer);
    return () => window.removeEventListener("keydown", focusComposer);
  }, []);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  useEffect(() => {
    const textarea = inputRef.current;
    if (!textarea) return;
    textarea.style.height = input ? 'auto' : '';
    if (input) textarea.style.height = `${Math.min(textarea.scrollHeight, 136)}px`;
  }, [input, open, expanded]);
  const notificationAudio = useRef<AudioContext | null>(null);
  useEffect(() => () => { void notificationAudio.current?.close().catch(() => {}); }, []);

  const [loading, setLoading] = useState(false);

  const [activityLabel, setActivityLabel] = useState("AIO is analyzing…");

  const [activeAnswerSource, setActiveAnswerSource] = useState<
    "premade" | "auronix" | "general"
  >("general");

  const [clearDialogOpen, setClearDialogOpen] = useState(false);

  const [clearingMemory, setClearingMemory] = useState(false);

  const [localMemoryReady, setLocalMemoryReady] = useState(false);

  const [visibleAnswer, setVisibleAnswer] = useState("");

  const [error, setError] = useState("");

  const [ticketStep, setTicketStep] = useState<TicketStep>("idle");
  const [ticketDraft, setTicketDraft] = useState<TicketDraft>(EMPTY_TICKET);

  const [quickIndex, setQuickIndex] = useState(-1);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const previousScrollTop=useRef(0);

  const abortRef = useRef<AbortController | null>(null);

  const currentAnswerRef = useRef("");
  const [pendingFileFormat,setPendingFileFormat]=useState<AioFileFormat>();
  const [activeWebSearch,setActiveWebSearch]=useState<Extract<AioStreamEvent,{type:"web_search"}>>();
  const [activeSources, setActiveSources] = useState<AioSource[]>([]);
  const currentSourcesRef = useRef<AioSource[]>([]);
  const currentActionsRef = useRef<AioAction[]>([]);
  const currentRequestIdRef = useRef("");
  const conversationIdRef = useRef('');
  const historyOwnerRef=useRef<string|null>(null);
  const [historyOwner,setHistoryOwner]=useState<string|null>(null);
  const renderedConversationId=conversationIdRef.current;
  const conversationTitleRef=useRef('New conversation');
  const titleSourceRef=useRef<'ai'|'manual'|'pending'>('pending');
  const titleTurnsRef=useRef(0);
  const conversationCreatedAtRef=useRef(Date.now());
  const [browserHistoryOpen,setBrowserHistoryOpen]=useState(false);

  const pathname = usePathname() || "/";

  useEffect(() => {
    if (!localMemoryReady || !selectionRequest?.prompt) {
      return;
    }

    setOpen(true);
    if (selectionRequest.model)
      setPreferences((current) => ({
        ...current,
        model: normalizeAioModelId(selectionRequest.model),
      }));
    setSelectedContext(selectionRequest.selectedText || "");
    setError("");
    setTicketStep("idle");
    setTicketDraft(EMPTY_TICKET);
    setInput(selectionRequest.prompt);

    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(
        selectionRequest.prompt.length,
        selectionRequest.prompt.length,
      );
    });
  }, [selectionRequest, localMemoryReady]);

  const quickQuestion = useMemo(
    () => (quickIndex >= 0 ? QUICK_QUESTIONS[quickIndex] : ""),
    [quickIndex],
  );

  useEffect(() => {
    const chooseNext = (previous: number) => {
      if (QUICK_QUESTIONS.length <= 1) return 0;
      let next = Math.floor(Math.random() * QUICK_QUESTIONS.length);
      if (next === previous) next = (next + 1) % QUICK_QUESTIONS.length;
      return next;
    };

    setQuickIndex((previous) => chooseNext(previous));

    const timer = window.setInterval(() => {
      setQuickIndex((previous) => chooseNext(previous));
    }, 30000);

    return () => window.clearInterval(timer);
  }, [pathname]);

  useEffect(() => {
    const initialize=(user:{uid:string}|null)=>{
      const owner=user?.uid || 'guest';
      if(historyOwnerRef.current===owner){setLocalMemoryReady(true);return;}
      const changed=historyOwnerRef.current!==null;
      if(changed){requestVersion.current++;abortRef.current?.abort();abortRef.current=null;setLoading(false);setVisibleAnswer('');currentAnswerRef.current='';setInput('');setError('');setCustomerAction(null);setActiveSources([]);setSelectedContext('');setTicketStep('idle');setTicketDraft(EMPTY_TICKET);setTranscriptOpen(false);setTranscriptEmail('');setTranscriptChallenge('');setTranscriptCode('');}
      historyOwnerRef.current=owner;setHistoryOwner(owner);
      let settings=DEFAULT_CHAT_PREFERENCES;
      try{settings=normalizeChatPreferences(JSON.parse(window.localStorage.getItem(CHAT_PREFERENCES_KEY)||'null'));if(settings.rememberHistory&&!changed)migrateLegacyBrowserConversations(window.localStorage,owner);}catch{}
      setPreferences(settings);
      const current=changed?freshBrowserConversation(owner):activeBrowserConversation(owner);
      conversationIdRef.current=current.id;conversationTitleRef.current=current.title;titleSourceRef.current=current.titleSource;titleTurnsRef.current=current.titleTurns;conversationCreatedAtRef.current=current.createdAt;
      setMessages(current.messages as ChatMessage[]);setLocalMemoryReady(true);
    };
    try{return onAuthStateChanged(auth,initialize);}catch{initialize(null);}
  }, []);

  useEffect(() => {
    if (!localMemoryReady || !historyOwner || historyOwner!==historyOwnerRef.current || renderedConversationId!==conversationIdRef.current) return;
    const owner=historyOwner;
    try {
      window.localStorage.setItem(CHAT_PREFERENCES_KEY,JSON.stringify(preferences));
      if(!preferences.rememberHistory){clearBrowserConversations(window.localStorage,owner);window.localStorage.removeItem(CHAT_STORAGE_KEY);}
      rememberBrowserConversation(window.localStorage,owner,{id:conversationIdRef.current,title:conversationTitleRef.current,titleSource:titleSourceRef.current,titleTurns:titleTurnsRef.current,createdAt:conversationCreatedAtRef.current,updatedAt:Date.now(),lastMessageAt:Date.now(),messages},preferences.rememberHistory);
      window.dispatchEvent(new Event(BROWSER_HISTORY_EVENT));
    } catch {}
  }, [messages, localMemoryReady, preferences, historyOwner, renderedConversationId]);

  useEffect(()=>{
    const renamed=()=>{const owner=historyOwnerRef.current;if(!owner)return;const current=activeBrowserConversation(owner);if(current.id===conversationIdRef.current&&current.titleSource==='manual'){conversationTitleRef.current=current.title;titleSourceRef.current='manual';}};
    window.addEventListener(BROWSER_HISTORY_EVENT,renamed);return()=>window.removeEventListener(BROWSER_HISTORY_EVENT,renamed);
  },[]);

  useEffect(() => {
    const node = scrollRef.current;

    if (!node || !stickToBottom) return;
    if (!messages.length && !visibleAnswer && !loading) {
      node.scrollTo({top:0,behavior:"auto"});
      return;
    }

    node.scrollTo({
      top: node.scrollHeight,
      behavior:
        loading || window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
    });
  }, [messages, visibleAnswer, loading, open, stickToBottom]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      clearTimeout(copyTimer.current);
    };
  }, []);

  const stopAnswer = () => {
    requestVersion.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;

    const partial = currentAnswerRef.current || visibleAnswer;

    if (partial.trim()) {
      setMessages((existing) => [
        ...existing,
        {
          id: currentRequestIdRef.current || makeId(),
          role: "assistant",
          content: partial,
          answerSource: activeAnswerSource,
          sources: currentSourcesRef.current,
          actions: currentActionsRef.current,
          requestId: currentRequestIdRef.current || undefined,
          interrupted: true,
        },
      ]);
    }

    currentAnswerRef.current = "";
    currentSourcesRef.current = [];
    currentActionsRef.current = [];
    currentRequestIdRef.current = "";

    setVisibleAnswer("");
    setActivityLabel("AIO is analyzing…");
    setLoading(false);
  };

  const selectSavedConversation=useCallback((chat:SavedConversationSelection)=>{
    setCustomerAction(null);
    requestVersion.current += 1;
    abortRef.current?.abort();
    abortRef.current=null;
    conversationIdRef.current = chat.id;
    conversationTitleRef.current=chat.title || 'New conversation';titleSourceRef.current=chat.titleSource || 'pending';titleTurnsRef.current=chat.titleTurns || 0;conversationCreatedAtRef.current=Date.now();
    setBrowserHistoryOpen(false);
    setMessages(
      chat.messages.map((m) => ({
        ...m,
        role: m.role === "assistant" ? "assistant" : "user",
      })),
    );
    setLoading(false);
    setVisibleAnswer("");
    setInput("");
    setError("");
    setRetryMessages(null);
    setSelectedContext("");
    setTranscriptOpen(false);
    setTicketStep("idle");
    currentAnswerRef.current = "";
    currentSourcesRef.current = [];
    currentActionsRef.current = [];
  },[]);
  useEffect(()=>{if(localMemoryReady&&savedConversation)selectSavedConversation(savedConversation);},[savedConversation,localMemoryReady,selectSavedConversation]);
  const togglePinnedAnswer = async (message: ChatMessage) => {
    if (!auth.currentUser) {
      setError("Sign in to pin answers to your account.");
      return;
    }
    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch("/api/aio/conversations", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: conversationIdRef.current,
          messageId: message.id,
          pinned: !message.pinned,
        }),
      });
      if (!response.ok)
        throw Error("The answer is still being saved. Try again in a moment.");
      setMessages((previous) =>
        previous.map((m) =>
          m.id === message.id ? { ...m, pinned: !m.pinned } : m,
        ),
      );
      window.dispatchEvent(new Event("aio-workspace-updated"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to pin answer.");
    }
  };

  const clearChatMemory = async () => {
    if (clearingMemory) return;
    setClearingMemory(true);
    requestVersion.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;

    await new Promise((resolve) => window.setTimeout(resolve, 250));

    currentAnswerRef.current = "";
    currentSourcesRef.current = [];
    currentActionsRef.current = [];
    currentRequestIdRef.current = "";
    if(historyOwnerRef.current){forgetBrowserConversation(window.localStorage,historyOwnerRef.current,conversationIdRef.current);const current=freshBrowserConversation(historyOwnerRef.current);conversationIdRef.current=current.id;conversationCreatedAtRef.current=current.createdAt;}
    conversationTitleRef.current='New conversation';titleSourceRef.current='pending';titleTurnsRef.current=0;
    setSelectedContext("");
    setRetryMessages(null);
    setMessages([]);
    setVisibleAnswer("");
    setInput("");
    setError("");
    setActivityLabel("AIO is analyzing…");
    setQuickIndex((previous) => {
      if (QUICK_QUESTIONS.length <= 1) return 0;
      let next = Math.floor(Math.random() * QUICK_QUESTIONS.length);
      if (next === previous) next = (next + 1) % QUICK_QUESTIONS.length;
      return next;
    });
    setLoading(false);
    try {
      window.localStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {}
    setClearingMemory(false);
    setClearDialogOpen(false);
  };

  const ticketPrompt = (content: string): ChatMessage => ({
    id: makeId(),
    role: "assistant",
    content,
  });

  const beginTicketFlow = (baseMessages = messages) => {
    if(loading)return;
    setError('');setTicketStep('idle');setSettingsOpen(false);setTranscriptOpen(false);
    setMessages([...baseMessages,ticketPrompt('Complete your support request below. Verify your email in the code box, then review and confirm before it is sent.')]);
    setCustomerAction({kind:'support_create',key:makeId()});
  };

  const continueTicketFlow = async (
    value: string,
    baseMessages: ChatMessage[],
  ) => {
    const answer = value.trim();
    const askAgain = (content: string) =>
      setMessages([...baseMessages, ticketPrompt(content)]);

    if (ticketStep === "name") {
      if (answer.length < 2)
        return askAgain(
          "Please enter your full name so I can attach it to the ticket.",
        );
      setTicketDraft((draft) => ({ ...draft, name: answer }));
      setTicketStep("email");
      return askAgain(
        "What email address should the support team use for replies?",
      );
    }

    if (ticketStep === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answer))
        return askAgain(
          "That email address does not look complete. Please enter a valid email address.",
        );
      setTicketDraft((draft) => ({ ...draft, email: answer }));
      setTicketStep("category");
      return askAgain(`Choose a category: ${TICKET_CATEGORIES.join(", ")}.`);
    }

    if (ticketStep === "category") {
      const category = TICKET_CATEGORIES.find(
        (item) => item.toLowerCase() === answer.toLowerCase(),
      );
      if (!category)
        return askAgain(
          `Please choose one of these categories: ${TICKET_CATEGORIES.join(", ")}.`,
        );
      setTicketDraft((draft) => ({ ...draft, category }));
      setTicketStep("subject");
      return askAgain("Give your request a short subject.");
    }

    if (ticketStep === "subject") {
      if (answer.length < 3)
        return askAgain(
          "Please enter a short subject with at least three characters.",
        );
      setTicketDraft((draft) => ({ ...draft, subject: answer }));
      setTicketStep("message");
      return askAgain(
        "Finally, describe what happened and what you need help with.",
      );
    }

    if (ticketStep === "confirm") {
      if (/^(cancel|no|stop)$/i.test(answer)) {
        setTicketStep("idle");
        setTicketDraft(EMPTY_TICKET);
        return askAgain(
          "Support-ticket creation cancelled. No ticket was created.",
        );
      }

      if (!/^(confirm|yes|submit|create)$/i.test(answer)) {
        return askAgain(
          "Type **Confirm** to create this support ticket, or **Cancel** to stop.",
        );
      }

      setTicketStep("creating");
      setLoading(true);
      setActiveSources([]);

      try {
        const response = await fetch("/api/aio/support-ticket", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...ticketDraft, confirmed: true }),
        });
        const data = await response.json();

        if (!response.ok || !data?.success || !data?.ticketId) {
          throw new Error(
            data?.error || "AIO could not create the support ticket.",
          );
        }

        window.sessionStorage.setItem(
          "auronix-support-handoff",
          JSON.stringify({
            ticketId: data.ticketId,
            subject: ticketDraft.subject,
          }),
        );
        setMessages([
          ...baseMessages,
          ticketPrompt(
            `Your support ticket was created successfully. Reference: **${data.ticketId}**.\n\n[Open Support Chat](/support/chat)`,
          ),
        ]);
        setTicketStep("idle");
        setTicketDraft(EMPTY_TICKET);
      } catch (caught) {
        setTicketStep("confirm");
        askAgain(
          caught instanceof Error
            ? userFacingError(caught)
            : "AIO could not create the support ticket. Please try again.",
        );
      } finally {
        setLoading(false);
      }

      return;
    }

    if (ticketStep !== "message") return;
    if (answer.length < 10) {
      return askAgain(
        "Please add a little more detail so the team can understand the issue.",
      );
    }

    const completedTicket = { ...ticketDraft, message: answer };
    setTicketDraft(completedTicket);
    setTicketStep("confirm");
    return askAgain(
      [
        "**Review this support ticket before submission:**",
        `- **Category:** ${completedTicket.category}`,
        `- **Subject:** ${completedTicket.subject}`,
        `- **Reply email:** ${completedTicket.email}`,
        "",
        "Type **Confirm** to create the ticket or **Cancel** to stop.",
      ].join("\n"),
    );
  };

  const submitTicketValue = (value: string) => {
    if (loading || ticketStep === "idle" || ticketStep === "creating") return;
    const userMessage: ChatMessage = {
      id: makeId(),
      role: "user",
      content: value,
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    void continueTicketFlow(value, nextMessages);
  };

  const sendMessage = async (
    event?: FormEvent,
    directText?: string,
    historyOverride?: ChatMessage[],
  ) => {
    event?.preventDefault();
    const text = (directText ?? input).trim();
    if (!localMemoryReady || !text || loading || abortRef.current) return;
    const history = historyOverride ?? messages;
    const nextMessages = [
      ...history,
      { id: makeId(), role: "user" as const, content: text },
    ];
    setError("");
    setRetryMessages(null);
    setInput("");
    setMessages(nextMessages);
    setStickToBottom(true);
    if (ticketStep !== "idle") {
      await continueTicketFlow(text, nextMessages);
      return;
    }
    if (TICKET_INTENT.test(text)) {
      beginTicketFlow(nextMessages);
      return;
    }
    setLoading(true);
    setActiveSources([]);
    setActivityLabel("AIO is analyzing…");
    setActiveAnswerSource("general");
    setVisibleAnswer("");

    currentAnswerRef.current = "";
    currentSourcesRef.current = [];
    currentActionsRef.current = [];
    currentRequestIdRef.current = "";

    const controller = new AbortController();
    abortRef.current = controller;
    const version = ++requestVersion.current;
    const isCurrent = () =>
      requestVersion.current === version && !controller.signal.aborted;

    let streamedFile:AioGeneratedFile|undefined;
    let streamedFileRequest:AioFileFormat|undefined;
    let streamedCustomerAction:CustomerActionKind|undefined;
    let streamedAnswer = "";
    let streamedSources: AioSource[] = [];
    let streamedActions: AioAction[] = [];
    let streamedRequestId = makeId();
    let streamedAnswerSource: "premade" | "auronix" | "general" = "general";
    let completed = false;
    let truncated = false;
    let streamedWebSearch:Extract<AioStreamEvent,{type:"web_search"}>|undefined;
    setActiveWebSearch(undefined);

    // Retry temporary failures quietly for up to 5 minutes. Stop cancels.
    const retryUntil = Date.now() + 5 * 60_000;
    let attempt = 0;
    let retryAfter = 0;
    let permanent = false;

    try {
     while (true) {
     try {
      if(preferences.sounds){try{notificationAudio.current ||= new AudioContext();void notificationAudio.current.resume().catch(()=>{});}catch{}}
      const token = auth.currentUser
        ? await auth.currentUser.getIdToken().catch(() => null)
        : null;

      const response = await fetch("/api/aio/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          pathname,
          conversationId: conversationIdRef.current,
          requestId: streamedRequestId,
          messages: currentChatContext(nextMessages, preferences.useContext),
          preferences: {
            model: normalizeAioModelId(preferences.model),
            fileFormat:pendingFileFormat,
            webSearch:preferences.webSearch,
            replyLength: preferences.followReplyDefaults
              ? undefined
              : preferences.replyLength,
            tone: preferences.followReplyDefaults
              ? undefined
              : preferences.tone,
            saveHistory: preferences.rememberHistory,
            shareDiagnostics: preferences.shareDiagnostics && preferences.rememberHistory,
            generateTitle:preferences.rememberHistory && titleSourceRef.current!=='manual' && (titleSourceRef.current==='pending' || titleTurnsRef.current<1 || (nextMessages.filter(m=>m.role==='user').length>=4 && titleTurnsRef.current<4)),
          },
          context: {
            selectedText: selectedContext || undefined,
            pageTitle:
              typeof document !== "undefined"
                ? document.title.slice(0, 240)
                : undefined,
          },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        retryAfter = Number(response.headers.get("retry-after")) || 0;
        permanent = response.status < 500 && response.status !== 408 && response.status !== 429;
        let message = "Unable to get an AIO response.";
        try {
          const data = await response.json();
          if (typeof data?.error === "string") message = data.error;
        } catch {
          // The public error above is intentionally generic.
        }
        throw new Error(message);
      }

      if (!response.body) {
        throw new Error("AIO streaming is unavailable in this browser.");
      }

      const handleEvent = (event: AioStreamEvent) => {
        if (event.type === "message_start") {
          streamedRequestId = event.requestId;
          currentRequestIdRef.current = event.requestId;
          return;
        }

        if (event.type === "status") {
          setActivityLabel(event.label);
          return;
        }

        if(event.type === "web_search"){streamedWebSearch=event;setActiveWebSearch(event);return;}
        if (event.type === "source") {
          if (
            !streamedSources.some((source) => source.id === event.source.id)
          ) {
            streamedSources = [...streamedSources, event.source];
            currentSourcesRef.current = streamedSources;
            setActiveSources(streamedSources);
          }
          return;
        }

        if (event.type === "action") {
          if (
            !streamedActions.some((action) => action.id === event.action.id)
          ) {
            streamedActions = [...streamedActions, event.action];
            currentActionsRef.current = streamedActions;
          }
          return;
        }

        if(event.type==='file_request'){streamedFileRequest=event.format;setPendingFileFormat(event.format);return;}
        if(event.type==='artifact'){streamedFile=event.file;setPendingFileFormat(undefined);return;}
        if (event.type === "token") {
          streamedAnswer += event.token;
          currentAnswerRef.current = streamedAnswer;
          setVisibleAnswer(streamedAnswer);
          return;
        }

        if (event.type === "message_complete") {
          completed = true;
          if(event.finalText){streamedAnswer=event.finalText;currentAnswerRef.current=event.finalText;setVisibleAnswer(event.finalText);}
          truncated = Boolean(event.truncated);
          streamedAnswerSource = event.answerSource;
          setActiveAnswerSource(event.answerSource);
          return;
        }

        if(event.type==='conversation_title'){
          conversationTitleRef.current=event.title;titleSourceRef.current=event.source || 'ai';titleTurnsRef.current=Math.max(event.turns || 0,nextMessages.filter(m=>m.role==='user').length);return;
        }
        if(event.type==='customer_action') {
          streamedCustomerAction=event.kind;
          setCustomerAction({kind:event.kind,seed:event.seed,key:makeId()});
          setSettingsOpen(false);setTranscriptOpen(false);
          return;
        }
        if (event.type === "error") {
          permanent = /TOO_LONG|TOO_LARGE|^FILE_/.test(String((event as { code?: string }).code));
          retryAfter = Number(/try again in (\d+) seconds/i.exec(event.message)?.[1]) || 0;
          throw new Error(event.message);
        }
      };

      for await (const event of paceAioEvents(
        revealAioWords(readAioStream(response.body), controller.signal),
        preferences.model,
        controller.signal,
      )) {
        if (!isCurrent()) return;
        handleEvent(event);
        if (event.type === "message_complete") break;
      }
      if (!isCurrent()) return;
      if (!completed)
        throw new Error(
          "The connection ended before the reply finished. Please retry.",
        );
      if (!streamedAnswer.trim()) {
        throw new Error("AIO returned an empty response.");
      }

      if(preferences.sounds&&notificationAudio.current?.state==='running'){
        try{const audio=notificationAudio.current,t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();osc.frequency.setValueAtTime(660,t);osc.frequency.setValueAtTime(880,t+.07);gain.gain.setValueAtTime(.025,t);gain.gain.exponentialRampToValueAtTime(.001,t+.18);osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.18);osc.onended=()=>{osc.disconnect();gain.disconnect();};}catch{}
      }
      setMessages((existing) => [
        ...existing,
        {
          id: streamedRequestId,
          role: "assistant",
          content: streamedAnswer.trim(),
          truncated,
          customerAction:streamedCustomerAction,
          file:streamedFile,
          fileRequest:streamedFileRequest,
          answerSource: streamedAnswerSource,
          sources: streamedSources,
          webSearch:streamedWebSearch,
          actions: streamedActions,
          requestId: streamedRequestId,
        },
      ]);

      window.setTimeout(
        () => window.dispatchEvent(new Event("aio-workspace-updated")),
        1000,
      );
      currentAnswerRef.current = "";
      currentSourcesRef.current = [];
      currentActionsRef.current = [];
      currentRequestIdRef.current = "";
      setVisibleAnswer("");
      break;
     } catch (failure) {
      const delay = Math.max(retryAfter * 1000, Math.min(30_000, 2_000 * 2 ** attempt++));
      if (!isCurrent() || permanent || streamedCustomerAction || Date.now() + delay > retryUntil) throw failure;
      streamedAnswer = ""; streamedSources = []; streamedActions = [];
      streamedFile = undefined; completed = false; truncated = false; retryAfter = 0;
      currentAnswerRef.current = "";
      setVisibleAnswer(""); setActiveSources([]);
      setActivityLabel("Still working on your answer…");
      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, delay);
        controller.signal.addEventListener("abort", () => { window.clearTimeout(timer); resolve(); }, { once: true });
      });
      if (!isCurrent()) return;
     }
     }
    } catch (caught) {
      if (!isCurrent()) {
        return;
      }

      if (streamedAnswer.trim()) {
        setMessages((existing) => [
          ...existing,
          {
            id: streamedRequestId,
            role: "assistant",
            content: streamedAnswer.trim(),
            answerSource: streamedAnswerSource,
            sources: streamedSources,
          webSearch:streamedWebSearch,
            actions: streamedActions,
            requestId: streamedRequestId,
            interrupted: true,
          },
        ]);
      }

      window.setTimeout(
        () => window.dispatchEvent(new Event("aio-workspace-updated")),
        1000,
      );
      currentAnswerRef.current = "";
      currentSourcesRef.current = [];
      currentActionsRef.current = [];
      currentRequestIdRef.current = "";
      setVisibleAnswer("");
      setRetryMessages(history);
      setError(
        caught instanceof Error
          ? userFacingError(caught)
          : "AIO is temporarily unable to respond.",
      );
    } finally {
      if (requestVersion.current === version) {
        setLoading(false);
        setActivityLabel("AIO is analyzing…");
        if (abortRef.current === controller) abortRef.current = null;
      }
    }
  };

  const startNewChat = () => {
    setPendingFileFormat(undefined);
    setCustomerAction(null);
    if (loading) return;
    requestVersion.current++;
    abortRef.current?.abort();
    abortRef.current=null;
    conversationIdRef.current = makeId();
    setSelectedContext("");
    setRetryMessages(null);
    currentAnswerRef.current = "";
    currentSourcesRef.current = [];
    currentActionsRef.current = [];
    currentRequestIdRef.current = "";
    setVisibleAnswer("");
    setError("");
    setTicketStep("idle");
    setTicketDraft(EMPTY_TICKET);
    setInput("");
    const owner=historyOwnerRef.current;
    if(owner){const current=freshBrowserConversation(owner);conversationIdRef.current=current.id;conversationCreatedAtRef.current=current.createdAt;}
    conversationTitleRef.current='New conversation';titleSourceRef.current='pending';titleTurnsRef.current=0;
    setMessages([]);window.dispatchEvent(new Event('aio-workspace-new'));
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  useEffect(() => {
    const start = () => {
      if (loading) return;
      startNewChat();
      setSettingsOpen(false);
      setTranscriptOpen(false);
    };
    window.addEventListener("aio-workspace-start", start);
    return () => window.removeEventListener("aio-workspace-start", start);
  }, [loading]);

  const submitFeedback = async (
    message: ChatMessage,
    rating: "helpful" | "not_helpful",
  ) => {
    if (!message.requestId || feedbackPending.current.has(message.id)) return;
    feedbackPending.current.add(message.id);
    try {
      const response = await fetch("/api/aio/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          responseId: message.requestId,
          conversationId: conversationIdRef.current,
          rating,
        }),
      });
      if (!response.ok) throw new Error();
      setFeedback((current) => ({ ...current, [message.id]: rating }));
    } catch {
      setError("Feedback could not be saved. You can try again.");
    } finally {
      feedbackPending.current.delete(message.id);
    }
  };
  const regenerateMessage = (messageIndex: number) => {
    if (loading) return;
    for (let i = messageIndex - 1; i >= 0; i--) {
      if (messages[i].sessionBoundary) break;
      const m = messages[i];
      if (m.role === "user") {
        void sendMessage(undefined, m.content, messages.slice(0, i));
        return;
      }
    }
  };
  const askQuick = (question: string) => void sendMessage(undefined, question);
  const copyMessage = async (message: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedId(message.id);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedId(""), 1800);
    } catch {
      setError("Copy is unavailable. Select the reply text to copy it.");
    }
  };
  const emailTranscript = async (event: FormEvent) => {
    event.preventDefault();
    if (transcriptBusy) return;
    if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !transcriptSecurityToken) { setTranscriptNotice("Please complete the security check before requesting or verifying a code."); return; }
    setTranscriptBusy(true);
    setTranscriptNotice("");
    setTranscriptSent(false);
    try {
      const response = await fetch("/api/aio/transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: transcriptEmail,
          turnstileToken: transcriptSecurityToken,
          challengeId: transcriptChallenge || undefined,
          code: transcriptChallenge
            ? normalizeVerificationCode(transcriptCode)
            : undefined,
          messages: messages
            .filter((m) => !m.sessionBoundary && m.content.trim())
            .slice(-100)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.error || "Unable to email the transcript.");
      if (result.challengeId) {
        setTranscriptChallenge(result.challengeId);
        setTranscriptCode("");
        setTranscriptNotice(
          result.queued
            ? "Your verification email is queued. We are retrying delivery; enter the code when it arrives."
            : "Check your inbox for a verification code. Enter it below to send this conversation.",
        );
      } else {
        setTranscriptSent(true);
        setTranscriptNotice(
          result.queued
            ? "Your transcript is queued. We will retry email delivery automatically."
            : "Transcript accepted by our mail service. Check your inbox and spam folder.",
        );
        setTranscriptChallenge("");
        setTranscriptCode("");
      }
    } catch (error) {
      setTranscriptNotice(
        userFacingError(error, "Unable to email the transcript. Please retry."),
      );
    } finally {
      setTranscriptBusy(false);
      setTranscriptSecurityToken("");
      setTranscriptSecurityReset(v => v + 1);
    }
  };
  const exportChat = () => {
    const text = messages
      .filter((m) => !m.sessionBoundary)
      .map((m) => `${m.role === "user" ? "You" : "AIO"}\n${m.content}`)
      .join("\n\n");
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "auronix-conversation.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const preference = <K extends keyof ChatPreferences>(
    key: K,
    value: ChatPreferences[K],
  ) =>
    setPreferences((current) => ({
      ...current,
      [key]: value,
      ...(key === "replyLength" || key === "tone"
        ? { followReplyDefaults: false }
        : {}),
    }));
  const scrollToLatest = () => {
    setStickToBottom(true);
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };
  return (
    <>
      <AnimatePresence>
        {!open && presentation !== "page" && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            onClick={() => setOpen(true)}
            aria-label="Open Auronix AI chat"
            className="auronix-ai-launcher aio-launcher"
          >
            <AuronixMark />
          </motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={
              presentation === "page"
                ? false
                : { opacity: 0, y: 18, scale: 0.94 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.94 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 280, damping: 28 }
            }
            ref={windowRef}
            tabIndex={-1}
            role={presentation === "page" ? "region" : "dialog"}
            aria-label="Auronix AI chat"
            className={`auronix-ai-window aio-window aio-support-panel ${presentation === "page" ? "aio-page-window" : expanded ? "aio-expanded" : ""}`}
          >
            <header className="aio-header">
              <div className="aio-header-leading">
                {presentation === 'page' ? (
                  <button type="button" onClick={() => onOpenHistory ? onOpenHistory() : setBrowserHistoryOpen(true)} aria-label="Open chat history"><History size={18}/></button>
                ) : (
                  <button type="button" aria-label={expanded ? 'Minimize chat' : 'Expand chat'} aria-pressed={expanded} onClick={() => setExpanded(value => !value)}>{expanded ? <Minimize2 size={17}/> : <Maximize2 size={17}/>}</button>
                )}
              </div>
              <div className="aio-identity">
                <AuronixMark />
                <div>
                  <strong>AIO Assistant</strong>
                  <small><span className="aio-agent-status" aria-hidden="true"/>Auronix Intelligence</small>
                </div>
              </div>
              <div className="aio-header-tools">
                <AioThemeToggle />
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <button type="button" aria-label="Open chat menu" title="Chat menu"><MoreHorizontal size={19}/></button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" sideOffset={10} className={`aio-chat-menu ${presentation === 'popup' ? 'aio-chat-menu-dark' : ''}`} onCloseAutoFocus={event => {
                    if (document.querySelector('[role="alertdialog"], [data-aio-history], [data-aio-model-panel]')) event.preventDefault();
                  }}>
                    <DropdownMenuItem disabled={loading || !messages.some(m => !m.sessionBoundary && m.content.trim())} onSelect={() => {
                      if(transcriptSent){setTranscriptSent(false);setTranscriptNotice('');}
                      setTranscriptOpen(value => !value);setSettingsOpen(false);
                    }}><Mail size={17}/>Send transcript</DropdownMenuItem>
                    <DropdownMenuItem asChild><Link href="/support"><LifeBuoy size={16}/>Support center</Link></DropdownMenuItem>
                    <DropdownMenuCheckboxItem checked={preferences.sounds} onCheckedChange={value=>preference('sounds',value===true)}><Volume2 size={16}/>Sounds</DropdownMenuCheckboxItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                {presentation !== 'page' && <button type="button" aria-label="Close Auronix AI chat" title="Minimize window" onClick={() => setOpen(false)}><X size={19}/></button>}
              </div>
            </header>
            {presentation === 'page' && <AioLaunchStrip/>}
            {!customerAction && transcriptOpen && (
              <form
                className="aio-transcript-form"
                onSubmit={emailTranscript}
                aria-label="Email conversation transcript"
              >
                <div className="aio-transcript-fields">
                  <div className="aio-transcript-heading">
                    <Mail size={22} />
                    <h2>
                      {transcriptSent
                        ? "Transcript requested"
                        : "Email your conversation"}
                    </h2>
                  </div>
                  <div className="aio-transcript-steps" aria-label="Transcript steps">
                    <span data-current={!transcriptChallenge && !transcriptSent}>Email</span>
                    <span data-current={!!transcriptChallenge}>Verify</span>
                    <span data-current={transcriptSent}>Requested</span>
                  </div>
                  <p>Keep your conversation, with formatted answers and a branded PDF. We’ll verify your email first.</p>
                  {!transcriptSent && (
                    <>
                      <label>
                        Email address
                        <input
                          type="email"
                          autoComplete="email"
                          required
                          maxLength={254}
                          value={transcriptEmail}
                          disabled={transcriptBusy || !!transcriptChallenge}
                          onChange={(e) => setTranscriptEmail(e.target.value)}
                          placeholder="you@example.com"
                        />
                      </label>
                      {transcriptChallenge && (
                        <VerificationCode value={transcriptCode} onChange={setTranscriptCode}
                          disabled={transcriptBusy} autoFocus label="Email verification code"
                          hint="Use the latest transcript code. It expires after 10 minutes." />
                      )}
                      {transcriptChallenge && (
                        <button
                          className="aio-transcript-restart"
                          type="button"
                          disabled={transcriptBusy}
                          onClick={() => {
                            setTranscriptChallenge("");
                            setTranscriptCode("");
                            setTranscriptNotice("");
                          }}
                        >
                          Change email or request a new code
                        </button>
                      )}
                    </>
                  )}
                  {!transcriptSent && <CustomerActionSecurity onToken={setTranscriptSecurityToken} resetKey={transcriptSecurityReset}/>}
                  <p role="status" aria-live="polite">
                    {transcriptNotice}
                  </p>
                </div>
                <div className="aio-transcript-actions">
                  {!transcriptSent && (
                    <button
                      className="ax-btn"
                      type="submit"
                      disabled={transcriptBusy || (!!transcriptChallenge && transcriptCode.length !== 6) || (!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !transcriptSecurityToken)}
                    >
                      {transcriptBusy
                        ? "Please wait…"
                        : transcriptChallenge
                          ? "Confirm and send transcript"
                          : "Send verification code"}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={transcriptBusy}
                    onClick={() => setTranscriptOpen(false)}
                  >
                    {transcriptSent ? "Back to chat" : "Cancel"}
                  </button>
                </div>
              </form>
            )}
            {customerAction ? <CustomerActionPanel key={customerAction.key} selection={customerAction} conversation={messages.map(m=>({role:m.role,content:m.content}))} conversationId={conversationIdRef.current} saveHistory={preferences.rememberHistory} onClose={()=>setCustomerAction(null)} onReceipt={result=>{setMessages(previous=>[...previous,{id:makeId(),role:'assistant',content:result.summary+(result.reference?`\nReference: ${result.reference}`:''),answerSource:'auronix'}]);window.dispatchEvent(new Event('aio-workspace-updated'));}}/> : transcriptOpen ? null : settingsOpen ? (
              <section className="aio-settings" aria-label="Chat preferences">
                <div className="aio-settings-heading">
                  <span>MAKE IT WORK FOR YOU</span>
                  <h2>Chat preferences</h2>
                  <p>Changes apply to your next message.</p>
                  <button
                    type="button"
                    className="aio-reset-defaults"
                    disabled={preferences.followReplyDefaults}
                    onClick={() => preference("followReplyDefaults", true)}
                  >
                    {preferences.followReplyDefaults
                      ? "Using Auronix reply defaults"
                      : "Use Auronix reply defaults"}
                  </button>
                </div>
                <div className="aio-model-description">
                  <strong>
                    {
                      AIO_MODELS.find((model) => model.id === normalizeAioModelId(preferences.model,launched))
                        ?.name
                    }
                  </strong>
                  <p>
                    {
                      AIO_MODELS.find((model) => model.id === normalizeAioModelId(preferences.model,launched))
                        ?.description
                    }
                  </p>
                  <Link href="/aio">Explore AIO models</Link>
                </div>
                <fieldset>
                  <legend>Reply length</legend>
                  <div className="aio-choice-group">
                    {(["adaptive", "brief", "detailed"] as const).map(
                      (value) => (
                        <button
                          type="button"
                          key={value}
                          aria-pressed={
                            !preferences.followReplyDefaults &&
                            preferences.replyLength === value
                          }
                          onClick={() => preference("replyLength", value)}
                        >
                          {value === "adaptive"
                            ? "Adaptive"
                            : value === "brief"
                              ? "Brief"
                              : "Detailed"}
                        </button>
                      ),
                    )}
                  </div>
                  <p>Keep it short or ask for a fuller explanation.</p>
                </fieldset>
                <fieldset>
                  <legend>Tone</legend>
                  <div className="aio-choice-group">
                    {(["professional", "friendly", "direct"] as const).map(
                      (value) => (
                        <button
                          type="button"
                          key={value}
                          aria-pressed={
                            !preferences.followReplyDefaults &&
                            preferences.tone === value
                          }
                          onClick={() => preference("tone", value)}
                        >
                          {value[0].toUpperCase() + value.slice(1)}
                        </button>
                      ),
                    )}
                  </div>
                </fieldset>
                {(
                  [
                    {
                      key: "useContext",
                      title: "Use conversation context",
                      text: "Keep your current conversation in mind.",
                    },
                    {
                      key: "showSources",
                      title: "Show supporting sources",
                      text: "Display retrieved Auronix references.",
                    },
                    {
                      key: "enterToSend",
                      title: "Enter to send",
                      text: "Use Shift + Enter for a new line.",
                    },
                    {
                      key: "rememberHistory",
                      title: "Save conversation history",
                      text: "Save conversations in History. Refresh starts a fresh chat. Signed-in conversations also sync to your account.",
                    },
                  ] as const
                ).map(({ key, title, text }) => (
                  <div className="aio-setting-row" key={key}>
                    <div>
                      <strong id={`aio-setting-${key}`}>{title}</strong>
                      <p>{text}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={preferences[key]}
                      aria-labelledby={`aio-setting-${key}`}
                      onClick={() => preference(key, !preferences[key])}
                    >
                      <span />
                    </button>
                  </div>
                ))}
                <div className="aio-setting-row">
                  <div>
                    <strong id="aio-setting-diagnostics">Share troubleshooting diagnostics</strong>
                    <p>Allow authorized Auronix admins to review redacted questions and answers for up to 48 hours. Off by default; your choice is remembered in this browser. <Link href="/privacy">Privacy policy</Link></p>
                  </div>
                  <button type="button" role="switch" aria-checked={preferences.shareDiagnostics && preferences.rememberHistory} aria-labelledby="aio-setting-diagnostics" disabled={!preferences.rememberHistory} onClick={()=>preference('shareDiagnostics',!preferences.shareDiagnostics)}><span/></button>
                </div>
                <div className="aio-privacy-note">
                  <ShieldCheck size={17} />
                  <p>
                    Turning memory off removes the saved browser transcript and
                    stops future account-history saves. Earlier account history
                    remains separate. Never share passwords or verification
                    codes.
                  </p>
                </div>
                <button
                  type="button"
                  className="aio-settings-done"
                  onClick={() => setSettingsOpen(false)}
                >
                  Back to conversation
                </button>
              </section>
            ) : (
              <>
                <div
                  className="aio-messages"
                  ref={scrollRef}
                  data-follow-output={stickToBottom}
                  onScroll={(event) => {
                    const el = event.currentTarget;
                    const top=el.scrollTop;
                    const previous=previousScrollTop.current,height=el.scrollHeight,viewport=el.clientHeight;
                    setStickToBottom(following=>followChatScroll(top,previous,height,viewport,following));
                    previousScrollTop.current=top;
                  }}
                >
                  {!messages.length && !visibleAnswer && !error && (
                    <div className="aio-welcome aio-intelligent-welcome">
                      <div className="aio-welcome-orbit" aria-hidden="true"><i/><i/><AuronixMark/></div>
                      <h2>How can I help you today?</h2>
                      <p>Find answers, explore Auronix, or get help with your next step.</p>
                      <div className="aio-starters" aria-label="Suggested questions">
                        {[
                          { icon: Compass, title: 'Explore Auronix', detail: 'Discover how we work', question: 'What does Auronix Commerce do?' },
                          { icon: BookOpen, title: 'Become a supplier', detail: 'Prepare for your next step', question: 'How can I become a supplier?' },
                          { icon: Sparkles, title: 'Discover AIO', detail: 'Explore intelligence and search', question: 'What can AIO help me with?' },
                          { icon: LifeBuoy, title: 'Get support', detail: 'Find help and guidance', question: 'How can I get support?' },
                        ].map(({icon: Icon,title,detail,question}) => <button type="button" key={question} onClick={() => askQuick(question)} disabled={!localMemoryReady}><span className="aio-starter-icon"><Icon size={19}/></span><span><strong>{title}</strong><small>{detail}</small></span><ArrowUpRight className="aio-starter-arrow" size={15}/></button>)}
                      </div>
                      <div className="aio-welcome-support"><Link href="/support"><LifeBuoy size={15}/>Visit support center<ArrowUpRight size={13}/></Link></div>
                    </div>
                  )}
                  <div className="aio-message-list">
                    {messages.map((message, index) => {
                      if (message.sessionBoundary)
                        return (
                          <div
                            key={message.id}
                            role="separator"
                            aria-label="Previous chat ended"
                            className="aio-boundary"
                          >
                            <span />
                            Previous chat ended · New chat
                            <span />
                          </div>
                        );
                      return (
                        <article
                          key={message.id}
                          className={`aio-message aio-${message.role}`}
                        >
                          <div className="aio-message-label">
                            {message.role === "assistant" ? (
                              <>
                                <AuronixMark />
                                <strong>AIO</strong>
                              </>
                            ) : (
                              <strong>You</strong>
                            )}
                          </div>
                          <div className="aio-message-body">
                            {message.role === "assistant" ? (
                              <>
                                <AIOWebSearchActivity event={message.webSearch} sources={message.sources || []}/>
                                <AIMessageContent content={message.content} developerContext={isDeveloperTopic(messages[index - 1]?.role === "user" ? messages[index - 1].content : "")} />
                                {message.file&&<AioFileCard file={message.file}/>}
                                {message.fileRequest&&pendingFileFormat===message.fileRequest&&<div className="aio-file-pending"><span>Next reply: {FILE_TYPES[message.fileRequest].label}</span><button type="button" onClick={()=>setPendingFileFormat(undefined)}>Use chat instead</button></div>}
                                {message.interrupted && (
                                  <p className="aio-interrupted">
                                    Reply stopped before it finished.
                                  </p>
                                )}
                                {message.truncated && (
                                  <button
                                    className="aio-continue"
                                    type="button"
                                    disabled={loading}
                                    onClick={() => askQuick("Continue")}
                                  >
                                    Continue reply <ArrowRight size={13} />
                                  </button>
                                )}
                                {preferences.showSources && (
                                  <AioMessageSources
                                    sources={message.sources || []}
                                  />
                                )}
                                <AioMessageActions
                                  actions={message.actions || []}
                                  onNavigate={(href) => router.push(href)}
                                />
                                {message.customerAction && isCustomerActionKind(message.customerAction) && <button className="aio-customer-action-link" type="button" onClick={()=>setCustomerAction({kind:message.customerAction!,key:makeId()})}>{CUSTOMER_ACTIONS[message.customerAction].title}<ArrowRight size={14}/></button>}
                                <div className="aio-message-tools">
                                  <MessageUtilityButton
                                    label={
                                      message.pinned
                                        ? "Unpin answer"
                                        : "Pin answer"
                                    }
                                    pressed={message.pinned}
                                    onClick={() =>
                                      void togglePinnedAnswer(message)
                                    }
                                  >
                                    <span aria-hidden="true">
                                      {message.pinned ? "★" : "☆"}
                                    </span>
                                  </MessageUtilityButton>
                                  <MessageUtilityButton
                                    label={
                                      copiedId === message.id
                                        ? "Copied"
                                        : "Copy"
                                    }
                                    onClick={() => void copyMessage(message)}
                                  >
                                    {copiedId === message.id ? (
                                      <Check size={14} />
                                    ) : (
                                      <Copy size={14} />
                                    )}
                                  </MessageUtilityButton>
                                  {message.requestId && (
                                    <>
                                      <MessageUtilityButton
                                        label="Regenerate"
                                        disabled={loading}
                                        onClick={() => regenerateMessage(index)}
                                      >
                                        <RefreshCw size={14} />
                                      </MessageUtilityButton>

                                      <MessageUtilityButton
                                        label="Helpful"
                                        pressed={
                                          feedback[message.id] === "helpful"
                                        }
                                        onClick={() =>
                                          void submitFeedback(
                                            message,
                                            "helpful",
                                          )
                                        }
                                      >
                                        <ThumbsUp size={14} />
                                      </MessageUtilityButton>
                                      <MessageUtilityButton
                                        label="Not helpful"
                                        pressed={
                                          feedback[message.id] === "not_helpful"
                                        }
                                        onClick={() =>
                                          void submitFeedback(
                                            message,
                                            "not_helpful",
                                          )
                                        }
                                      >
                                        <ThumbsDown size={14} />
                                      </MessageUtilityButton>
                                    </>
                                  )}
                                </div>
                              </>
                            ) : (
                              <div className="aio-user-text">
                                {message.content}
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                    {loading && (
                      <article className="aio-message aio-assistant">
                        <div className="aio-message-label">
                          <AuronixMark />
                          <strong>AIO</strong>
                        </div>
                        <div className="aio-message-body">
                          <AIOWebSearchActivity event={activeWebSearch} sources={activeSources}/>
                          {visibleAnswer ? (
                            <div className="aio-streaming">
                              <AIMessageContent content={visibleAnswer} streaming developerContext={isDeveloperTopic(messages[messages.length - 1]?.role === "user" ? messages[messages.length - 1].content : "")} />
                              <span className="aio-stream-cursor" />
                            </div>
                          ) : (
                            <div className="aio-thinking" role="status">
                              <span>
                                <i />
                                <i />
                                <i />
                              </span>
                              <span className="aio-thinking-text">{activityLabel}</span>
                            </div>
                          )}
                        </div>
                      </article>
                    )}
                    {error && (
                      <div className="aio-error" role="alert">
                        <p>{error}</p>
                        {retryMessages && (
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => {
                              const last = [...messages]
                                .reverse()
                                .find((m) => m.role === "user");
                              if (last)
                                void sendMessage(
                                  undefined,
                                  last.content,
                                  retryMessages,
                                );
                            }}
                          >
                            <RefreshCw size={13} />
                            Try again
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  {ticketStep === "category" && (
                    <div
                      className="aio-ticket-choices"
                      aria-label="Ticket categories"
                    >
                      {TICKET_CATEGORIES.map((category) => (
                        <button
                          type="button"
                          key={category}
                          onClick={() => submitTicketValue(category)}
                        >
                          {category}
                        </button>
                      ))}
                    </div>
                  )}
                  {ticketStep === "confirm" && (
                    <div
                      className="aio-ticket-choices"
                      aria-label="Confirm support ticket"
                    >
                      <button
                        type="button"
                        onClick={() => submitTicketValue("Confirm")}
                      >
                        Confirm & create
                      </button>
                      <button
                        type="button"
                        onClick={() => submitTicketValue("Cancel")}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                  {ticketStep !== "idle" && ticketStep !== "creating" && (
                    <button
                      type="button"
                      className="aio-cancel-ticket"
                      onClick={() => {
                        setTicketStep("idle");
                        setTicketDraft(EMPTY_TICKET);
                        setMessages((existing) => [
                          ...existing,
                          ticketPrompt(
                            "Ticket creation cancelled. No ticket was created.",
                          ),
                        ]);
                      }}
                    >
                      Cancel ticket creation
                    </button>
                  )}
                </div>
                {!stickToBottom && (
                  <button
                    type="button"
                    className="aio-jump"
                    aria-label="Jump to latest message"
                    onClick={scrollToLatest}
                  >
                    <ArrowDown size={15} />
                    Latest reply
                  </button>
                )}
                <div className="aio-composer-area">
                  <AioModelPicker model={normalizeAioModelId(preferences.model,launched)} models={AIO_MODELS} depth={preferences.replyLength} usingDefaults={preferences.followReplyDefaults} disabled={loading} dark={presentation==='popup'} onModel={value=>{setPendingFileFormat(undefined);preference('model',value);}} onDepth={value=>preference('replyLength',value)} onReset={()=>setPreferences(current=>({...current,replyLength:'adaptive',followReplyDefaults:true}))}/>

                  {pendingFileFormat && <div className="aio-output-selection" role="status"><span>{FILE_TYPES[pendingFileFormat].label}</span><button type="button" onClick={() => setPendingFileFormat(undefined)} aria-label="Cancel file output"><X size={13}/></button></div>}
                  {quickQuestion &&
                    messages.length > 0 &&
                    !loading &&
                    ticketStep === "idle" && (
                      <button
                        type="button"
                        className="aio-quick"
                        onClick={() => askQuick(quickQuestion)}
                      >
                        <AuronixMark className="aio-inline-mark" />
                        <span>{quickQuestion}</span>
                      </button>
                    )}
                  <form
                    data-auronix-ai-form
                    onSubmit={sendMessage}
                    className="aio-composer"
                  >
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild><button type="button" className="aio-composer-tool" aria-label="Open chat tools" disabled={loading}><Plus size={21}/></button></DropdownMenuTrigger>
                      <DropdownMenuContent side="top" align="start" sideOffset={12} className={`aio-chat-menu ${presentation === 'popup' ? 'aio-chat-menu-dark' : ''}`}>
                        {normalizeAioModelId(preferences.model,launched) === 'aio-3' && <>
                          <DropdownMenuCheckboxItem checked={preferences.webSearch} onCheckedChange={value=>preference("webSearch",value===true)}>Search with Snuzeiiii</DropdownMenuCheckboxItem>
                          <DropdownMenuSeparator/>
                          <DropdownMenuLabel>Create a file</DropdownMenuLabel>
                          <DropdownMenuRadioGroup value={pendingFileFormat || 'auto'} onValueChange={value => setPendingFileFormat(value === 'auto' ? undefined : value as AioFileFormat)}>
                            <DropdownMenuRadioItem value="auto">Auto / chat</DropdownMenuRadioItem>
                            {Object.entries(FILE_TYPES).map(([format,type]) => <DropdownMenuRadioItem key={format} value={format}>{type.label}</DropdownMenuRadioItem>)}
                          </DropdownMenuRadioGroup>
                          <DropdownMenuSeparator/>
                        </>}
                    <DropdownMenuLabel>Conversation</DropdownMenuLabel>
                    <DropdownMenuItem disabled={loading} onSelect={() => { startNewChat(); setSettingsOpen(false); setTranscriptOpen(false); }}><Plus size={16}/>New chat</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => onOpenHistory ? onOpenHistory() : setBrowserHistoryOpen(true)}><History size={16}/>Chat history</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => { setSettingsOpen(value => !value); setTranscriptOpen(false); }}><Settings2 size={16}/>Chat settings</DropdownMenuItem>
                    {presentation !== 'page' && <DropdownMenuItem asChild><Link href="/aio/chat"><ExternalLink size={16}/>Open full-page chat</Link></DropdownMenuItem>}
                    <DropdownMenuSeparator/>
                    <DropdownMenuItem onSelect={() => { setCustomerAction({kind:null,key:makeId()}); setSettingsOpen(false); setTranscriptOpen(false); }}><ShieldCheck size={16}/>Customer actions</DropdownMenuItem>
                    <DropdownMenuItem disabled={loading || ticketStep !== 'idle'} onSelect={() => { setSettingsOpen(false); setTranscriptOpen(false); beginTicketFlow(); }}><Ticket size={16}/>Create a support ticket</DropdownMenuItem>
                    <DropdownMenuSeparator/>
                    <DropdownMenuItem disabled={loading || !messages.some(m => !m.sessionBoundary && m.content.trim())} onSelect={() => {
                      if (!transcriptOpen && transcriptSent) { setTranscriptSent(false); setTranscriptNotice(''); }
                      setTranscriptOpen(value => !value); setSettingsOpen(false);
                    }}><Mail size={16}/>Email conversation</DropdownMenuItem>
                    <DropdownMenuItem disabled={!messages.some(m => !m.sessionBoundary)} onSelect={exportChat}><Download size={16}/>Download conversation</DropdownMenuItem>
                    <DropdownMenuSeparator/>
                    <DropdownMenuItem className="aio-menu-danger" disabled={clearingMemory || ticketStep === 'creating'} onSelect={() => setClearDialogOpen(true)}><Trash2 size={16}/>Clear saved chat memory</DropdownMenuItem>

                      </DropdownMenuContent>
                    </DropdownMenu>
                    <textarea
                      ref={inputRef}
                      value={input}
                      onChange={(event) => {
                        setInput(event.target.value);
                      }}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          preferences.enterToSend &&
                          !event.shiftKey &&
                          !event.nativeEvent.isComposing
                        ) {
                          event.preventDefault();
                          void sendMessage();
                        }
                      }}
                      aria-label="Your message"
                      maxLength={5000}
                      rows={1}
                      disabled={loading}
                      placeholder={
                        ticketStep === "idle"
                          ? "Write a message…"
                          : "Your reply…"
                      }
                    />
                    {input.length > 4000 && <span className="aio-count" aria-live="polite">{5000 - input.length} left</span>}
                    {messages.length > 0 && <button type="button" className="aio-composer-tool" aria-label="Download chat" title="Download chat" disabled={loading} onClick={() => {
                      const text = messages.map(message => `${message.role === "user" ? "You" : "AIO"}:\n${message.content}`).join("\n\n");
                      const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
                      const link = document.createElement("a");
                      link.href = url; link.download = "aio-chat.txt"; link.click();
                      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                    }}><Download size={18} aria-hidden="true"/></button>}
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild><button type="button" className="aio-composer-tool aio-emoji-trigger" aria-label="Open emoji picker" disabled={loading}><Smile size={20}/></button></DropdownMenuTrigger>
                      <DropdownMenuContent side="top" align="end" className={`aio-chat-menu aio-emoji-menu ${presentation === 'popup' ? 'aio-chat-menu-dark' : ''}`} onCloseAutoFocus={event => { event.preventDefault(); inputRef.current?.focus(); }}>
                        <DropdownMenuLabel>Choose an emoji</DropdownMenuLabel>
                        {['😊','👍','🙏','🎉','❤️','✅','👋','💡'].map(emoji => <DropdownMenuItem key={emoji} aria-label={`Insert ${emoji}`} onSelect={() => setInput(value => (value + emoji).slice(0,5000))}>{emoji}</DropdownMenuItem>)}
                      </DropdownMenuContent>
                    </DropdownMenu>
                    {loading ? (
                      <button
                        type="button"
                        disabled={ticketStep === "creating"}
                        onClick={stopAnswer}
                        aria-label={
                          ticketStep === "creating"
                            ? "Creating support ticket"
                            : "Stop AI response"
                        }
                      >
                        {ticketStep === "creating" ? (
                          <Spinner className="h-4 w-4" />
                        ) : (
                          <Square size={15} fill="currentColor" />
                        )}
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={!localMemoryReady || !input.trim()}
                        aria-label="Send message"
                      >
                        <ArrowUp size={19} />
                      </button>
                    )}
                  </form>
                  <div className="aio-composer-footer">
                    <span className="aio-powered-by">Powered by <AuronixMark/> Auronix · AI assistant</span>
                    <button type="button" onClick={() => setSettingsOpen(true)}>
                      {preferences.followReplyDefaults
                        ? "Reply style"
                        : preferences.replyLength === "adaptive"
                          ? "Adaptive"
                          : preferences.replyLength === "brief"
                            ? "Brief replies"
                            : "Detailed replies"}
                      <ChevronDown size={11} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <ChatHistoryDialog open={browserHistoryOpen} onOpenChange={setBrowserHistoryOpen} onOpen={selectSavedConversation}/>
      <AlertDialog
        open={clearDialogOpen}
        onOpenChange={(nextOpen) => {
          if (!clearingMemory) setClearDialogOpen(nextOpen);
        }}
      >
        <AlertDialogContent className="max-w-[min(92vw,420px)] rounded-[26px] border-border bg-background p-6 shadow-[0_28px_100px_rgba(0,0,0,0.34)]">
          <AlertDialogHeader className="text-left">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/10 text-red-600 dark:text-red-300">
              <Trash2 className="h-5 w-5" />
            </div>
            <AlertDialogTitle className="font-sans text-xl font-bold tracking-tight">
              Delete this chat history?
            </AlertDialogTitle>
            <AlertDialogDescription className="font-sans text-sm leading-6 text-foreground-muted">
              This removes the saved Auronix AI conversation from this browser.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6 gap-2 sm:gap-2">
            <AlertDialogCancel
              disabled={clearingMemory}
              className="h-11 rounded-xl border-border bg-secondary/60 px-5 font-sans font-semibold"
            >
              Keep chat
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={clearingMemory}
              onClick={(event) => {
                event.preventDefault();
                void clearChatMemory();
              }}
              className="h-11 rounded-xl bg-red-600 px-5 font-sans font-semibold text-white hover:bg-red-700 disabled:cursor-wait disabled:opacity-70"
            >
              {clearingMemory ? (
                <Spinner className="mr-2 h-4 w-4" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              {clearingMemory ? "Clearing chat…" : "Delete chat history"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
export default AIChat;
function safeChatHref(value: string | undefined) {
  if (!value) return undefined;
  if (value.startsWith("/") && !value.startsWith("//") && !/[\\\s]/.test(value))
    return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {}
  return undefined;
}

function AioMessageSources({ sources }: { sources: AioSource[] }) {
  const [open, setOpen] = useState(false);

  if (!sources.length) return null;

  return (
    <div className="mt-3 border-t border-border/60 pt-2">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground-muted transition hover:text-foreground"
        aria-expanded={open}
      >
        Sources · {sources.length}
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="mt-2 space-y-2">
          {sources.map((source) => {
            const href = safeChatHref(source.route || source.url);
            return (
              <div
                key={source.id}
                className="rounded-xl border border-border bg-secondary/35 p-3"
              >
                <div className="text-xs font-semibold">{isDeveloperTopic(source.title, [source.route || ""]) ? <DeveloperLogo /> : source.title}</div>
                {source.excerpt && (
                  <div className="mt-1 line-clamp-3 text-[11px] leading-5 text-foreground-muted">
                    {source.excerpt}
                  </div>
                )}
                {href && (
                  <a
                    href={href}
                    target={source.url ? "_blank" : undefined}
                    rel={source.url ? "noopener noreferrer" : undefined}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-accent"
                  >
                    Open source
                    {source.url ? (
                      <ExternalLink className="h-3 w-3" />
                    ) : (
                      <ArrowRight className="h-3 w-3" />
                    )}
                  </a>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AioMessageActions({
  actions,
  onNavigate,
}: {
  actions: AioAction[];
  onNavigate: (href: string) => void;
}) {
  if (!actions.length) return null;

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {actions
        .filter((action) => Boolean(safeChatHref(action.href)))
        .map((action) => (
          <button
            type="button"
            key={action.id}
            onClick={() => onNavigate(action.href)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-accent/25 bg-accent/10 px-3 py-2 text-xs font-semibold text-accent transition hover:bg-accent/15"
          >
            {action.label}
            <ArrowRight className="h-3 w-3" />
          </button>
        ))}
    </div>
  );
}

function MessageUtilityButton({
  children,
  label,
  onClick,
  disabled,
  pressed,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] transition hover:bg-secondary hover:text-foreground"
    >
      {children}
      <span>{label}</span>
    </button>
  );
}
