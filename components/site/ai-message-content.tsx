"use client";
import Link from "next/link";
import { DeveloperLogo } from "@/components/developers/brand";
import { isDeveloperTopic } from "@/lib/aio/developer-brand";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Root, Element, ElementContent } from "hast";
import "./aio-reply-animation.css";

// Keep Markdown structure intact; animate only prose, never code or raw HTML.
function revealWords() {
  return (tree: Root) => {
    function walk(node: Root | Element) {
      if (node.type === "element" && ["pre", "code", "svg"].includes(node.tagName)) return;
      node.children = node.children.flatMap((child): typeof node.children => {
        if (child.type === "element") walk(child);
        if (child.type !== "text") return [child];
        return child.value.split(/(\s+)/u).filter(Boolean).map((value): ElementContent =>
          /^\s+$/u.test(value) ? { type: "text", value } : {
            type: "element", tagName: "span", properties: { className: ["aio-reply-word"] },
            children: [{ type: "text", value }],
          });
      }) as typeof node.children;
    }
    walk(tree);
  };
}
export function AIMessageContent({ content, developerContext = false, streaming = false }: { content: string; developerContext?: boolean; streaming?: boolean }) {
  return (
    <div className={`aio-markdown${streaming ? " aio-reply-live" : ""}`}>
      {(developerContext || isDeveloperTopic(content)) && <Link className="aio-developer-reply-brand" href="/aio/developers" aria-label="Explore AIO for developers"><DeveloperLogo /><span>Developer platform · Explore →</span></Link>}
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={streaming ? [revealWords] : []}
        components={{
          a: ({ href, children }) => (
            <a
              href={href}
              target={href?.startsWith("/") ? undefined : "_blank"}
              rel={href?.startsWith("/") ? undefined : "noopener noreferrer"}
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="aio-table-wrap">
              <table>{children}</table>
            </div>
          ),
          pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
