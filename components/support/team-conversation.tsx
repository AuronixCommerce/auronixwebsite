"use client";
import {RouteArtwork} from '@/components/site/route-artwork';
import { supportRequestSchema } from "@/lib/support/request";
import { userFacingError } from "@/lib/user-facing-error";
import { useEffect, useState } from "react";
import { readApplicationPrefill } from "@/lib/application-prefill";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Headphones, Check, Copy } from "lucide-react";
import { TICKET_CATEGORIES } from "@/lib/constants";
import { Spinner, FormField } from "@/components/design/primitives";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
export function TeamConversation() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    category: "",
    subject: "",
    message: "",
  });
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("from") === "appointment") {
      setForm(prev => ({...prev, category:"Partnership", subject:"Request a partnership call time", message:"I’d like to arrange a partnership call.\n\nMy preferred dates and times:\nMy time zone:\nWhat I’d like to discuss:"}));
      return;
    }
    if (new URLSearchParams(window.location.search).get("from") === "aio3") {
      setForm(prev => ({...prev, category:"Technical", subject:"AIO 3 limited early-access request", message:"I’d like to be considered for AIO 3 early access.\n\nMy intended use case:\n\nWhat I’d like to explore:"}));
      return;
    }
    if (
      new URLSearchParams(window.location.search).get("from") !== "application"
    )
      return;
    const value = readApplicationPrefill("auronix-application-contact");
    if (value)
      setForm({
        name: value.name,
        email: value.email,
        category: "Partnership",
        subject: value.subject,
        message: value.message,
      });
  }, []);
  const [ticketId, setTicketId] = useState("");
  const [replyToken, setReplyToken] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [messages, setMessages] = useState<
    { role: "You" | "Auronix AI" | "Auronix team"; content: string }[]
  >([]);
  const update = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));
  useEffect(() => {
    if (!ticketId || !replyToken || messages[messages.length - 1]?.role !== "You") return;
    const abort = new AbortController();
    async function readReplies() {
      try {
        const response = await fetch('/api/support/reply', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'read',ticketId,replyToken}),signal:abort.signal,cache:'no-store'});
        const data = await response.json();
        if(response.ok && !abort.signal.aborted && data.messages?.length && data.messages[data.messages.length - 1].role !== 'customer') setMessages([{role:'You',content:form.message}, ...data.messages.map((m: any) => ({role:m.role==='customer'?'You':m.role==='ai'?'Auronix AI':'Auronix team',content:m.content}))]);
      } catch {} // Keep the saved receipt and retry on the next read.
    }
    void readReplies();
    const timer=setInterval(readReplies,8000);
    return ()=>{abort.abort();clearInterval(timer);};
  }, [ticketId,replyToken,messages,form.message]);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (!ticketId) {
      const validation=supportRequestSchema.safeParse({...form,confirmed:true});
      if(!validation.success){setError(validation.error.issues[0]?.message || 'Review your request.');return;}
    }
    setBusy(true);
    try {
      if (!ticketId) {
        const response = await fetch("/api/aio/support-ticket", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, confirmed: true }),
        });
        const data = await response.json();
        if (!response.ok) throw Error(data.error);
        setTicketId(data.ticketId);
        setReplyToken(data.replyToken);
        setMessages([{ role: "You", content: form.message }]);
      } else {
        const text = reply.trim();
        if (!text) return;
        const response = await fetch("/api/support/reply", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ticketId,
            replyToken,
            email: form.email.trim(),
            message: text,
          }),
        });
        const data = await response.json();
        if (!response.ok || !data.success)
          throw new Error(data.error || "Unable to send your message.");
        setMessages((prev) => [
          ...prev,
          { role: "You", content: text },
          ...(data.automated && data.response
            ? [{ role: "Auronix AI" as const, content: String(data.response) }]
            : []),
        ]);
        setReply("");
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? userFacingError(e)
          : "Unable to send. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="ac-team-conversation">
      <header>
        <Link href="/support">
          <ArrowLeft size={17} /> Support center
        </Link>
        <span>
          <Headphones size={18} /> Support team
        </span>
      </header>
      <div className="ac-team-intro">
        <span className="ac-eyebrow">LET’S GET IT SORTED</span>
        <h1>
          What can we
          <br />
          help you with?
        </h1>{!ticketId&&<RouteArtwork/>}
        <p>
          Send the team a message. Replies arrive by email. Automated replies,
          when enabled, are clearly identified as Auronix AI.
        </p>
      </div>
      {ticketId ? (
        <>
          <div className="ac-ticket-receipt">
            <Check size={20} />
            <div>
              <strong>Conversation created</strong>
              <p>
                Your reference: <code>{ticketId}</code>
              </p>
            </div>
            <button
              aria-label="Copy ticket reference"
              className="ac-icon-button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(ticketId);
                  setCopied(true);
                } catch {
                  setError("Unable to copy. Select the reference manually.");
                }
              }}
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
          <div
            className="ac-team-messages"
            role="log"
            aria-label="Support conversation"
            aria-live="polite"
          >
            {messages.map((m, i) => (
              <article
                key={i}
                className="ac-message"
                data-role={m.role === "You" ? "user" : "assistant"}
              >
                <div className="ac-message-label">{m.role}</div>
                <p className="ac-message-content">{m.content}</p>
              </article>
            ))}
          </div>
          <form onSubmit={send} className="ac-composer">
            <textarea
              aria-label="Follow-up message"
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Add a detail…"
              maxLength={5000}
              required
              rows={2}
            />
            <button
              disabled={busy || !reply.trim()}
              aria-label="Send follow-up"
            >
              {busy ? (
                <Spinner className="h-5 w-5" />
              ) : (
                <ArrowRight size={20} />
              )}
            </button>
          </form>
          <p className="ac-support-fine">
            Team replies will be sent to {form.email}. Keep your reference for
            follow-up.
          </p>
        </>
      ) : (
        <form onSubmit={send} className="ac-team-form">
          <div className="ac-form-pair">
            <FormField label="Name" required>
              <Input
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                required
                minLength={2}
                autoComplete="name"
              />
            </FormField>
            <FormField label="Email" required>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                required
                autoComplete="email"
              />
            </FormField>
          </div>
          <FormField label="Category" required>
            <Select
              value={form.category}
              onValueChange={(v) => update("category", v)}
            >
              <SelectTrigger aria-label="Category">
                <SelectValue placeholder="Choose a topic" />
              </SelectTrigger>
              <SelectContent>
                {TICKET_CATEGORIES.map((c) => (
                  <SelectItem value={c} key={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Subject" required>
            <Input
              value={form.subject}
              onChange={(e) => update("subject", e.target.value)}
              required
              minLength={3}
              maxLength={150}
            />
          </FormField>
          <FormField label="Message" required>
            <Textarea
              value={form.message}
              onChange={(e) => update("message", e.target.value)}
              required
              minLength={10}
              maxLength={5000}
              rows={5}
            />
          </FormField>
          <button className="ac-button" disabled={busy}>
            {busy ? <Spinner className="h-5 w-5" /> : <ArrowRight size={18} />}{" "}
            {busy ? "Sending…" : "Start a conversation"}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="ac-chat-error">
          {error}
        </p>
      )}
      <p className="ac-support-fine">
        Don’t include passwords, verification codes, or payment details.
      </p>
    </section>
  );
}
