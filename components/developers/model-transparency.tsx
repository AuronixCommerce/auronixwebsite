import Link from "next/link";
import { ArrowUpRight, Database, Gauge, Layers3, ShieldCheck } from "lucide-react";

const models = [
  { id: "aio-one", title: "AIO One", use: "Everyday questions, short drafting, introductory sourcing explanations" },
  { id: "aio-2", title: "AIO 2", use: "Comparisons, structured reasoning, and supplier evaluation workflows" },
  { id: "aio-2-fast", title: "AIO 2 Fast", use: "Short responses, navigation, and lightweight extraction prompts" },
];
const tasks = [
  ["E-commerce catalog parsing", "SKU extraction and attribute normalization", "Not yet published", "Not yet published"],
  ["SKU matching", "Exact-match and fuzzy-match accuracy", "Not yet published", "Not yet published"],
  ["Procurement reasoning", "Rubric-scored response quality", "Not yet published", "Not yet published"],
];
export function AioModelTransparency() {
  return <section className="dev-section" id="technical-specs" aria-labelledby="aio-spec-heading">
    <span className="dev-kicker">PUBLIC MODEL CARDS · API V1</span>
    <h2 id="aio-spec-heading" className="mt-3 text-3xl font-semibold tracking-tight">AIO model specifications.</h2>
    <p className="mt-4 max-w-3xl text-sm leading-7 text-foreground-muted">AIO One, AIO 2, and AIO 2 Fast are product-level API aliases managed by Auronix. They are not independently trained Auronix foundation models. The backend currently selects configured third-party models using the Groq inference service.</p>
    <div className="mt-7 grid gap-4 md:grid-cols-3">
      {models.map(m=><article key={m.id} className="rounded-2xl border border-border bg-card p-6">
        <span className="font-mono text-xs text-foreground-muted">{m.id}</span><h3 className="mt-3 text-xl font-semibold">{m.title}</h3>
        <p className="mt-3 text-sm leading-6 text-foreground-muted">{m.use}</p>
        <p className="mt-6 border-t border-border pt-4 text-xs leading-6 text-foreground-muted">Model identity and architecture depend on configuration; Auronix-trained weights or e-commerce-specific fine-tuning have not been documented.</p>
      </article>)}
    </div>
    <div className="mt-7 grid gap-4 sm:grid-cols-2">
      {[
        {icon:Layers3,title:"Supported input",description:"Up to 32 text messages and 16,384 UTF-8 bytes of combined message content per v1 request. This is an API input constraint, not the underlying model's context window."},
        {icon:Database,title:"Output limits",description:"1–8,192 completion tokens, 4,096 by default. Streaming, file attachments, and tool calls are not supported by the v1 developer API."},
        {icon:Gauge,title:"Architecture & latency",description:"Auronix owns the API/application layer and model aliases. Inference currently uses Groq-hosted model services. Model context windows, tokens/second, p50/p95 latency and quantization details are not independently verified for each alias."},
        {icon:ShieldCheck,title:"Data handling",description:"Auronix's API usage ledger stores billing and token metadata rather than request and response text. Prompts are transmitted to an external inference provider. We do not claim Auronix-only processing or blanket zero retention."},
      ].map(({icon:Icon,title,description})=><article key={title} className="rounded-2xl border border-border bg-card p-5"><Icon size={20} className="text-foreground-muted"/><h3 className="mt-3 font-semibold">{title}</h3><p className="mt-2 text-sm leading-7 text-foreground-muted">{description}</p></article>)}
    </div>
    <p className="mt-5 text-xs leading-6 text-foreground-muted"><strong>Training and domain focus:</strong> AIO's application workflows can support catalog normalization, supplier comparisons, and SKU reasoning through prompting and integrated tools. No verified Auronix-owned pretraining datasets, custom training runs, or benchmark-specific fine-tuning datasets are documented.</p>
    <div className="mt-12">
      <span className="dev-kicker">BENCHMARK VALIDATION</span><h3 className="mt-2 text-2xl font-semibold">Results must be reproducible.</h3>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-foreground-muted">Scores are intentionally unpublished until identical datasets, configuration, repeated trials, and scoring rules can be evaluated and reviewed against baseline models.</p>
      <div className="dev-table-wrap mt-5 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th>Task</th><th>Measure</th><th>AIO 2</th><th>Standard baseline</th></tr></thead><tbody>{tasks.map(t=><tr key={t[0]}>{t.map((cell,i)=><td key={i}>{cell}</td>)}</tr>)}</tbody></table></div>
      <p className="mt-4 text-xs leading-6 text-foreground-muted">Proposed protocol: held-out product catalogs for parsing, verified part-number pairs for SKU matching, blinded human rubric scoring for reasoning. Future results should disclose sample sizes, model versions, confidence intervals, latency, and cost.</p>
      <Link href="/aio/developers/terms" className="dev-text-link mt-4 inline-flex items-center gap-2">Read data and API terms <ArrowUpRight size={15}/></Link>
    </div>
  </section>;
}
