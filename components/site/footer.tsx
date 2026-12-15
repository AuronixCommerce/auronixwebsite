"use client";
import { userFacingError } from "@/lib/user-facing-error";
import { Spinner } from "@/components/design/primitives";

import { FormEvent, useEffect, useState } from "react";

import Link from "next/link";
import { AmazonLink } from "./amazon-link";
import { AuronixMark } from "@/components/site/auronix-mark";

import {
  CheckCircle2,
  Mail,
  Facebook,
  Instagram,
  Linkedin,
  MessageCircle,
  Twitter,
  Send,
} from "lucide-react";
import { onValue, ref } from "firebase/database";
import { db } from "@/lib/firebase";
import { SHOP_URL } from "@/lib/constants";

type PublicCompanySettings = {
  companyName?: string;
  footerDescription?: string;
  whatsapp?: string;
  linkedin?: string;
  instagram?: string;
  facebook?: string;
  x?: string;
};

function socialUrl(
  platform: "whatsapp" | "linkedin" | "instagram" | "facebook" | "x",
  raw?: string,
) {
  const value = String(raw || "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) ? url.toString() : "";
    } catch {
      return "";
    }
  }
  if (platform === "whatsapp") {
    const digits = value.replace(/\D/g, "");
    return /^\d{8,15}$/.test(digits) ? `https://wa.me/${digits}` : "";
  }
  const handle = value.replace(/^@/, "").replace(/^\/+|\/+$/g, "");
  if (!handle || /[\s<>]/.test(handle)) return "";
  const bases = {
    linkedin: "https://www.linkedin.com/",
    instagram: "https://www.instagram.com/",
    facebook: "https://www.facebook.com/",
    x: "https://x.com/",
  };
  return `${bases[platform]}${handle}`;
}

export function Footer() {
  const [company, setCompany] = useState<PublicCompanySettings>({});
  const [email, setEmail] = useState("");

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!db) return;
    return onValue(
      ref(db, "site/settings/company"),
      (snapshot) => setCompany(snapshot.val() || {}),
      () => setCompany({}),
    );
  }, []);

  const socials = [
    {
      key: "whatsapp" as const,
      label: "WhatsApp",
      icon: MessageCircle,
      value: company.whatsapp,
    },
    {
      key: "linkedin" as const,
      label: "LinkedIn",
      icon: Linkedin,
      value: company.linkedin,
    },
    {
      key: "instagram" as const,
      label: "Instagram",
      icon: Instagram,
      value: company.instagram,
    },
    {
      key: "facebook" as const,
      label: "Facebook",
      icon: Facebook,
      value: company.facebook,
    },
    { key: "x" as const, label: "X", icon: Twitter, value: company.x },
  ]
    .map((item) => ({ ...item, href: socialUrl(item.key, item.value) }))
    .filter((item) => item.href);

  const [message, setMessage] = useState("");

  const [success, setSuccess] = useState(false);

  const subscribe = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading || !email.trim()) {
      return;
    }

    setLoading(true);

    setMessage("");

    setSuccess(false);

    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",

          Accept: "application/json",
        },

        body: JSON.stringify({
          email: email.trim(),
        }),

        cache: "no-store",
      });

      const contentType = response.headers.get("content-type") || "";

      let data: {
        success?: boolean;
        alreadySubscribed?: boolean;
        confirmationRequired?: boolean;
        error?: string;
      } | null = null;

      if (contentType.includes("application/json")) {
        data = await response.json();
      } else {
        throw new Error(
          "Newsletter service is temporarily unavailable. Please try again later.",
        );
      }

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.error || "Unable to subscribe to the newsletter.",
        );
      }

      setSuccess(true);

      setMessage(
        data.alreadySubscribed
          ? "You are already subscribed."
          : data.confirmationRequired
            ? "Check your email and confirm your subscription."
            : "You are now subscribed to Auronix Commerce updates.",
      );

      setEmail("");
    } catch (error) {
      setSuccess(false);

      setMessage(
        error instanceof Error
          ? userFacingError(error)
          : "Unable to subscribe to the newsletter.",
      );
    } finally {
      setLoading(false);
    }
  };

  const groups = [
    { title: "Commerce & partners", links: [["/solutions", "What we do"], ["/projects/kesar-lane", "Kesar Lane · Our retail brand"], ["/amazon-store", "AuronixDirect on Amazon"], ["/supplier", "Become a supplier"], ["/supplier/track", "Supplier workspace"], ["/seller", "Seller access"], ["/partnership-call", "Book a partnership call"]] },
    { title: "AIO & discovery", links: [["/account", "Your Auronix account"],["/snuzeiiii", "Snuzeiiii · Free search"],["/aio", "Meet AIO"], ["/aio/3", "Hello, AIO 3"], ["/aio/one/goodbye", "Goodbye, AIO One"], ["/aio/chat", "Open chat workspace"], ["/aio/developers", "AIO for developers"], ["/aio/developers/console", "Developer console"], ["/whats-new", "What’s new"]] },
    { title: "Company & help", links: [["/about", "About Auronix"], ["/company-verification", "Company verification"], ["/guides", "Video guides"], ["/help", "Help center"], ["/support/contact", "Contact support"], ["/status", "Service status"]] },
  ];
  return (
    <footer className="ac-footer site-footer border-t border-border text-foreground" data-feedback-label="Website footer">
      <div className="site-footer-inner">
        <div className="site-footer-columns">
          <div className="site-footer-brand">
            <Link href="/" className="inline-flex items-center gap-3"><AuronixMark/><span className="font-semibold tracking-tight">{company.companyName || "Auronix Commerce LLC"}</span></Link>
            <p>{company.footerDescription || "Wholesale relationships. Thoughtful commerce. Built around the next opportunity."}</p>
            <AmazonLink destination="page" compact className="amazon-footer-link" />
            {socials.length>0 && <div className="site-footer-socials" aria-label="Auronix Commerce social profiles">{socials.map(item=>{const Icon=item.icon;return <a key={item.key} href={item.href} target="_blank" rel="noopener noreferrer" aria-label={`Auronix Commerce on ${item.label}`}><Icon size={18}/></a>;})}</div>}
          </div>
          {groups.map(group=><div className="site-footer-group" key={group.title}><h3>{group.title}</h3><nav aria-label={group.title}>{group.links.map(([href,label])=><Link key={href} href={href} data-feedback-label={label}>{label}</Link>)}</nav></div>)}
        </div>
        <section className="site-footer-newsletter" aria-labelledby="footer-news-title" data-feedback-label="Footer newsletter subscription">
          <div><span className="site-footer-eyebrow"><Mail size={15}/> A NOTE FROM AURONIX</span><h3 id="footer-news-title">Good things. In your inbox.</h3><p>Product updates, partnership news and what’s next for AIO.</p></div>
          <div className="site-footer-subscribe"><form onSubmit={subscribe}><label className="sr-only" htmlFor="footer-news-email">Newsletter email address</label><input id="footer-news-email" type="email" required value={email} onChange={event=>setEmail(event.target.value)} placeholder="Your email address" autoComplete="email"/><button type="submit" disabled={loading}>{loading?<Spinner className="h-4 w-4"/>:<Send size={16}/>} {loading?"Subscribing…":"Subscribe"}</button></form>
          {message&&<p className={success?'site-footer-success':'site-footer-error'} role={success?'status':'alert'}>{success&&<CheckCircle2 size={16}/>} {message}</p>}
          <p className="site-footer-consent">Confirm by email. <Link href="/newsletter/unsubscribe">Unsubscribe</Link> whenever you like.</p></div>
        </section>
        <div className="site-footer-bottom"><p>© {new Date().getFullYear()} Auronix Commerce LLC.</p><nav aria-label="Policies and preferences"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/seller/policy">Seller policy</Link><Link href="/cookie-policy">Cookies</Link><button type="button" onClick={()=>window.dispatchEvent(new Event("auronix:open-cookie-settings"))}>Cookie settings</button><button type="button" onClick={()=>window.dispatchEvent(new Event("auronix:feedback"))}>Report an issue</button><a href={SHOP_URL} target="_blank" rel="noopener noreferrer">Affiliate shop ↗</a></nav></div>
      </div>
    </footer>
  );
}
