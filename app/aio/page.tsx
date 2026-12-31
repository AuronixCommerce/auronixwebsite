import { AioNextPreview } from "@/components/site/aio-next";
import { SpatialStage } from '@/components/site/spatial-stage';
import Link from "next/link";
import { AuronixMark } from "@/components/site/auronix-mark";
import { AioTryButton } from "@/components/site/aio-try-button";
import { availableAioModels } from "@/lib/aio/models";
import { aioThreeLaunched } from "@/lib/aio/launch";
import { buildSeo } from "@/lib/seo";
import {
  ArrowRight,
  BookOpen,
  MessageSquare,
  Settings2,
  Zap,
} from "lucide-react";
export const metadata = buildSeo({
  title: "Introducing AIO 2",
  description:
    "Meet Auronix Intelligence (AIO), the AI assistant developed by Auronix Commerce LLC, with selectable modes, conversation context, and reply preferences.",
  path: "/aio",
});
export const dynamic = "force-dynamic";
export default function AioPage() {
  return (
    <div className="aio-model-page">
      <section className="ax-wrap aio-model-hero">
        <AuronixMark />
        <span className="ax-kicker">INTRODUCING AIO 2</span>
        <h1>
          A clearer answer.
          <br />A better next step.
        </h1>
        <p>
          Meet Auronix Intelligence, our AI assistant developed by Auronix Commerce LLC. Explore our distinct AIO experiences for thoughtful answers, connected knowledge, and practical workflows.
        </p>
        <div>
          <Link href="/aio/chat" className="ax-btn">Open full-page chat <ArrowRight size={16}/></Link>
          <AioTryButton>Open popup</AioTryButton>
          <Link href="/aio/developers" className="ax-btn ax-btn-secondary">Build with the AIO API <ArrowRight size={16}/></Link>
          <Link href="/guide" className="ax-text-link">Watch the video guide <ArrowRight size={16}/></Link>
          <a href="#aio-modes" className="ax-text-link">
            Explore the modes <ArrowRight size={16} />
          </a>
        </div>
        <span className="aio-model-disclosure">
          Developed by Auronix Commerce LLC. AIO combines Auronix knowledge, reasoning configurations, and integrations with third-party foundation models. <Link href="/aio/developers#technical-specs" className="underline">Technical details</Link>.
        </span>
      </section>
      <div className="ax-wrap"><SpatialStage kind="intelligence" className="spatial-aio-hero"/><AioNextPreview /></div>
      <section className="ax-wrap ax-section" id="aio-modes">
        <div className="ax-section-heading">
          <div>
            <span className="ax-kicker">YOUR QUESTION. YOUR CHOICE.</span>
            <h2>Choose your AIO.</h2>
          </div>
          <p>Choose a mode from the selector inside chat.</p>
        </div>
        <div className="aio-model-cards">
          {availableAioModels(aioThreeLaunched()).map((model) => (
            <article className="ax-panel" key={model.id}>
              <span className="ax-kicker">{model.label}</span>
              <AuronixMark />
              <h3>{model.name}</h3>
              <span className="text-xs font-medium text-foreground-muted">Auronix Intelligence · Developed by Auronix Commerce LLC</span>
              <p>{model.description}</p>
              <AioTryButton model={model.id}>Try {model.name}</AioTryButton>
            </article>
          ))}
        </div>
      </section>
      <section className="ax-wrap ax-section aio-model-features">
        {[
          {
            icon: BookOpen,
            title: "Context that matters",
            text: "Relevant Auronix references and your current conversation help shape the reply.",
          },
          {
            icon: Settings2,
            title: "An answer your way",
            text: "Choose brief or detailed replies, adjust tone, and control conversation memory.",
          },
          {
            icon: MessageSquare,
            title: "A practical next step",
            text: "Find a page, explore a partnership, or start a support request with confirmation.",
          },
        ].map(({ icon: Icon, title, text }) => (
          <article key={title}>
            <Icon size={25} />
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </section>
      <section className="ax-wrap ax-section"><div className="rounded-2xl border border-border bg-card p-7 sm:p-10"><span className="ax-kicker">OPEN TECHNICAL DOCUMENTATION</span><h2>Know what powers your AIO experience.</h2><p className="mt-4 max-w-2xl text-sm leading-7 text-foreground-muted">Review the API contracts, mode descriptions, supported limits, infrastructure disclosures, and benchmark validation plan. Measured performance figures are published only after reproducible testing.</p><Link href="/aio/developers#technical-specs" className="ax-text-link">Read the model cards <ArrowRight size={16}/></Link></div></section>
      <section className="ax-wrap aio-model-bottom">
        <h2>Start with a question.</h2>
        <p>
          AI replies can be incomplete or mistaken. Verify important details.
          Application approvals and account decisions remain with the team.
          Model availability and response times vary with deployment configuration.
        </p>
        <AioTryButton />
      </section>
    </div>
  );
}
