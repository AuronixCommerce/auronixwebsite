import { createHash } from "crypto";
import { adminDb } from "@/lib/firebase-admin";
import {generateConversationTitle,cleanConversationTitle} from './conversation-title';

const SAFE_ID = /^[a-zA-Z0-9_-]{8,128}$/;

function clean(value: string, max: number) {
  return value.trim().replace(/\s+/g, " ").slice(0, max);
}

export function normalizeConversationId(value: string | undefined) {
  const candidate = String(value || "").trim();
  return SAFE_ID.test(candidate) ? candidate : null;
}

export function conversationTitleSource(value:any):'ai'|'manual'|'pending' {
  if(value?.titleSource==='ai'||value?.titleSource==='manual')return value.titleSource;
  const first=Object.values<any>(value?.messages || {}).filter(m=>m.role==='user').sort((a,b)=>Number(a.createdAt)-Number(b.createdAt))[0]?.content || '';
  return !value?.title||['New conversation','Auronix conversation'].includes(value.title)||value.title===clean(first,64)?'pending':'manual';
}

export async function saveAuthenticatedAioTurn(input: {
  uid: string;
  conversationId: string;
  userContent: string;
  assistantContent: string;
  sourceIds: string[];
  model?: string;
  requestId?: string;
  sources?: unknown[];
  title?:string|null;
}) {
  const conversationId = normalizeConversationId(input.conversationId);
  if (!conversationId) return;

  const base = adminDb.ref(`aioConversations/${input.uid}/${conversationId}`);
  const now = Date.now();
  const turnId = createHash("sha256")
    .update(input.requestId || `${now}-${Math.random()}`)
    .digest("hex");
  const title=cleanConversationTitle(input.title);
  const result=await base.transaction((current) => ({
    ...(current || {}),
    title: conversationTitleSource(current)==='manual'?current.title:title || current?.title || 'New conversation',
    titleSource: conversationTitleSource(current)==='manual'?'manual':title?'ai':conversationTitleSource(current),
    titleStatus: title?'ready':current?.titleStatus || 'pending',
    ...(title?{titleTurns:Object.values<any>(current?.messages || {}).filter(m=>m.role==='user').length+(current?.messages?.[`${turnId}-user`]?0:1)}:{}),
    createdAt: current?.createdAt || now,
    updatedAt: now,
    lastMessageAt: now,
    messages: {
      ...(current?.messages || {}),
      [`${turnId}-user`]: {
        role: "user",
        content: input.userContent.slice(0, 6000),
        createdAt: now,
      },
      [`${turnId}-assistant`]: {
        role: "assistant",
        content: input.assistantContent.slice(0, 16000),
        createdAt: now + 1,
        sourceIds: input.sourceIds.slice(0, 8),
        sources: JSON.parse(JSON.stringify(input.sources || [])),
        requestId: input.requestId || "",
        model: input.model || "",
        pinned: current?.messages?.[`${turnId}-assistant`]?.pinned === true,
      },
    },
  }));
  const saved=result.snapshot.val();return saved?{title:saved.title,source:conversationTitleSource(saved),turns:Number(saved.titleTurns)||0}:undefined;
}

export async function listAuthenticatedAioConversations(
  uid: string,
  query = "",
) {
  const snapshot = await adminDb.ref(`aioConversations/${uid}`).get();
  if (!snapshot.exists()) return [];

  return Object.entries(
    snapshot.val() as Record<string, Record<string, unknown>>,
  )
    .map(([id, value]) => ({
      id,
      title: String(value.title || "Auronix conversation").slice(0, 100),
      titleSource: conversationTitleSource(value),
      titleStatus:value.titleStatus || (conversationTitleSource(value)==='pending'?'pending':'ready'),
      titleTurns:Number(value.titleTurns)||0,
      createdAt: Number(value.createdAt || 0),
      updatedAt: Number(value.updatedAt || 0),
      lastMessageAt: Number(value.lastMessageAt || 0),
      pinnedCount: Object.values(
        (value.messages || {}) as Record<string, any>,
      ).filter((m) => m.pinned === true).length,
      searchText: `${value.title || ""} ${Object.values(
        (value.messages || {}) as Record<string, any>,
      )
        .map((m) => m.content || "")
        .join(" ")}`.toLowerCase(),
    }))
    .filter(
      (c) =>
        !query ||
        c.searchText.includes(query.trim().toLowerCase().slice(0, 200)),
    )
    .map(({ searchText, ...c }) => c)
    .sort((a, b) => b.lastMessageAt - a.lastMessageAt)
    .slice(0, 50);
}

export async function getAuthenticatedAioConversation(uid: string, id: string) {
  const conversationId = normalizeConversationId(id);
  if (!conversationId) return null;

  const snapshot = await adminDb
    .ref(`aioConversations/${uid}/${conversationId}`)
    .get();
  if (!snapshot.exists()) return null;

  const value = snapshot.val() || {};
  const messages =
    value.messages && typeof value.messages === "object"
      ? Object.entries(
          value.messages as Record<string, Record<string, unknown>>,
        )
          .map(([messageId, message]) => ({
            id: String(message.requestId || messageId),
            pinned: message.pinned === true,
            sources: Array.isArray(message.sources) ? message.sources : [],
            role: message.role === "assistant" ? "assistant" : "user",
            content: String(message.content || "").slice(0, 16000),
            createdAt: Number(message.createdAt || 0),
            sourceIds: Array.isArray(message.sourceIds)
              ? message.sourceIds.slice(0, 8)
              : [],
          }))
          .sort((a, b) => a.createdAt - b.createdAt)
      : [];

  return {
    id: conversationId,
    title: String(value.title || "Auronix conversation").slice(0, 100),
    titleSource:conversationTitleSource(value),
    titleTurns:Number(value.titleTurns)||0,
    createdAt: Number(value.createdAt || 0),
    updatedAt: Number(value.updatedAt || 0),
    messages,
  };
}

export async function deleteAuthenticatedAioConversation(
  uid: string,
  id: string,
) {
  const conversationId = normalizeConversationId(id);
  if (!conversationId) return false;

  await adminDb.ref(`aioConversations/${uid}/${conversationId}`).remove();
  return true;
}

export async function updateAuthenticatedAioConversation(
  uid: string,
  id: string,
  change: { title?: string; messageId?: string; pinned?: boolean },
) {
  const conversationId = normalizeConversationId(id);
  if (!conversationId) return false;
  const ref = adminDb.ref(`aioConversations/${uid}/${conversationId}`);
  const result = await ref.transaction((value) => {
    if (!value) return value;
    if (change.title !== undefined)
      return {
        ...value,
        title: change.title.trim().slice(0, 100),
        titleSource:'manual',
        titleStatus:'ready',
        updatedAt: Date.now(),
      };
    const key = Object.keys(value.messages || {}).find(
      (k) =>
        k === change.messageId ||
        value.messages[k].requestId === change.messageId,
    );
    if (!key || value.messages[key].role !== "assistant") return;
    return {
      ...value,
      messages: {
        ...value.messages,
        [key]: { ...value.messages[key], pinned: change.pinned === true },
      },
      updatedAt: Date.now(),
    };
  });
  return result.committed && result.snapshot.exists();
}

export async function nameLegacyAioConversation(uid:string,id:string){
  const safe=normalizeConversationId(id);if(!safe)return;
  const ref=adminDb.ref(`aioConversations/${uid}/${safe}`),now=Date.now(),lease=createHash('sha256').update(`${now}-${Math.random()}`).digest('hex');
  const claimed=await ref.transaction(v=>!v||conversationTitleSource(v)!=='pending'||Number(v.titleLeaseUntil)>now||Number(v.titleAttemptAt)>now-60000?undefined:{...v,titleLease:lease,titleLeaseUntil:now+30000,titleAttemptAt:now,titleStatus:'pending'});
  if(!claimed.committed)return;
  const v=claimed.snapshot.val(),messages=Object.values<any>(v.messages||{}).sort((a,b)=>Number(a.createdAt)-Number(b.createdAt)).filter(m=>['user','assistant'].includes(m.role)).map(m=>({role:m.role as 'user'|'assistant',content:String(m.content||'')}));
  const title=await generateConversationTitle(messages);
  await ref.transaction(current=>!current||current.titleLease!==lease||conversationTitleSource(current)!=='pending'?undefined:{...current,...(title?{title,titleSource:'ai',titleTurns:messages.filter(m=>m.role==='user').length}:{}),titleStatus:title?'ready':'failed',titleLeaseUntil:0});
}
