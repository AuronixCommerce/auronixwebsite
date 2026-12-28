"use client";
import { cleanWebCitations } from "@/lib/aio/web-citations";
import Link from "next/link";
import { DeveloperLogo } from "@/components/developers/brand";
import { isDeveloperTopic } from "@/lib/aio/developer-brand";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Root, Element } from "hast";
import "./aio-reply-animation.css";


// Stable component identities preserve the table element, selection and scroll
// position when ReactMarkdown parses another chunk.
const components: Components = {
  a: ({ href, children }) => {
    const citation = typeof children === "string" && /^\d{1,3}$/.test(children) && href?.startsWith("http");
    return (
    <a href={href} className={citation ? "aio-cite" : undefined}
       aria-label={citation ? "Source " + children : undefined} target={href?.startsWith("/") ? undefined : "_blank"}
       rel={href?.startsWith("/") ? undefined : "noopener noreferrer"}>{children}</a>
    );
  },
  table: ({ children, node }) => {
    const head = node?.children.find((item):item is Element=>item.type==="element" && item.tagName==="thead");
    const row = head?.children.find((item):item is Element=>item.type==="element" && item.tagName==="tr");
    const columns = row?.children.filter(item=>item.type==="element" && item.tagName==="th").length || 1;
    return <div className="aio-table-wrap" tabIndex={0} role="region" aria-label="Response table">
      <table style={{minWidth:Math.min(columns,40)*108}}>{children}</table>
    </div>;
  },
  pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
};

const cursorHosts = new Set(["p","li","h1","h2","h3","h4","h5","h6","td","th"]);
// Attach a single, non-text cursor to the end of the last visible block. In a
// partial GFM row the parser pads empty cells, which must not steal the cursor.
function followText() {
  return (tree: Root) => {
    function find(parent:Root|Element, host?:Element):Element|undefined {
      for(let i=parent.children.length-1;i>=0;i--){
        const child=parent.children[i];
        if(child.type==="text" && child.value.trim())return host;
        if(child.type!=="element")continue;
        const accepts=cursorHosts.has(child.tagName) ||
          (child.tagName==="code" && parent.type==="element" && parent.tagName==="pre");
        const result=find(child,accepts?child:host);
        if(result)return result;
      }
    }
    const target=find(tree) || tree;
    target.children.push({type:"element",tagName:"span",properties:{className:["aio-writing-dot"],ariaHidden:"true"},children:[]});
  };
}

export function AIMessageContent({ content, developerContext = false, streaming = false }: { content: string; developerContext?: boolean; streaming?: boolean }) {
  return (
    <div className={`aio-markdown${streaming ? " aio-reply-live" : ""}`}>
      {(developerContext || isDeveloperTopic(content)) && <Link className="aio-developer-reply-brand" href="/aio/developers" aria-label="Explore AIO for developers"><DeveloperLogo /><span>Developer platform · Explore →</span></Link>}
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={streaming ? [followText] : []}
        components={components}
      >
        {cleanWebCitations(content)}
      </ReactMarkdown>
    </div>
  );
}
