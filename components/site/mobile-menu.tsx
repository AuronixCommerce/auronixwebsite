"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { Building2, ChevronDown, Code2, Handshake, House, LifeBuoy, Search, X, BookOpen } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { NAV_GROUPS, pageFor } from "@/lib/design/navigation";
import { openSearch } from "@/components/design/search-trigger";
import { openAio } from "@/lib/aio-selection";
import { AuronixMark } from "./auronix-mark";
import { AmazonLink } from "./amazon-link";
import { ThemeToggle } from "./theme-toggle";
import { SnuzeiiiiBrand } from "./snuzeiiii-brand";
import { DeveloperLogo } from "@/components/developers/brand";

const groupIcons = [Building2, Handshake, Handshake, BookOpen];
export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState<string | null>(null);
  const pendingAction = useRef<(() => void) | null>(null);
  function launch(action: () => void) {
    pendingAction.current = action;
    onClose();
  }
  return <Dialog open={open} onOpenChange={value => { if (!value) onClose(); }}>
    <DialogContent id="auronix-mobile-navigation" className="ac-mobile-nav ac-mobile-menu-v2" onCloseAutoFocus={event => {
      event.preventDefault();
      const action = pendingAction.current;
      pendingAction.current = null;
      if (action) requestAnimationFrame(action);
      else document.querySelector<HTMLButtonElement>('.ax-mobile-toggle')?.focus();
    }}>
      <div className="mobile-menu-heading">
        <Link href="/" onClick={onClose} aria-label="Auronix Commerce home"><AuronixMark /><span>AURONIX<small>COMMERCE LLC</small></span></Link>
        <DialogClose asChild><button type="button" className="mobile-menu-close" aria-label="Close navigation"><X size={20} /></button></DialogClose>
      </div>
      <div className="mobile-menu-intro"><DialogTitle>Where to next?</DialogTitle><DialogDescription>Your connections, all in one place.</DialogDescription></div>
      <button className="mobile-menu-search" type="button" aria-label="Search Auronix" onClick={() => launch(openSearch)}><Search size={19} /><span>Search Auronix</span><span>Search</span></button>
      <nav className="mobile-menu-scroll" aria-label="Mobile navigation">
        <div className="mobile-menu-shortcuts">
          {[{href:"/",label:"Home",Icon:House},{href:"/solutions",label:"Solutions",Icon:Handshake},{href:"/support",label:"Support",Icon:LifeBuoy}].map(({href,label,Icon}) => <Link key={href} href={href} onClick={onClose} aria-current={pathname===href?"page":undefined}><Icon size={21}/><span>{label}</span></Link>)}
        </div>
        <div className="mobile-menu-groups">{NAV_GROUPS.map((group,index) => {const Icon=groupIcons[index] || BookOpen;const active=expanded===group.title;return <section key={group.title}>
          <button type="button" aria-expanded={active} aria-controls={`mobile-group-${index}`} onClick={()=>setExpanded(active?null:group.title)}><Icon size={18}/><span>{group.title}</span><ChevronDown size={17}/></button>
          <div id={`mobile-group-${index}`} hidden={!active}>{group.paths.map(path=>{const page=pageFor(path);return page?<Link key={path} href={path} onClick={onClose} aria-current={pathname===path?"page":undefined}>{page.title}</Link>:null;})}</div>
        </section>;})}</div>
        <Link href="/aio/developers" className="mobile-menu-developer" onClick={onClose} aria-current={pathname?.startsWith('/aio/developers')?"page":undefined}><DeveloperLogo/><span><Code2 size={15}/> Explore the developer platform</span></Link>
        <Link href="/snuzeiiii" className="mobile-menu-snuzeiiii" onClick={onClose} aria-current={pathname==='/snuzeiiii'?"page":undefined}><span className="sn-mobile-brand-row"><SnuzeiiiiBrand/><span className="sn-free-tag">FREE</span></span><span className="sn-mobile-caption"><Search size={15}/> Smart search. AIO Overviews.</span></Link>
        <AmazonLink destination="page" compact onClick={onClose} className="mobile-menu-amazon"/>
      </nav>
      <div className="mobile-menu-footer">
        <div className="mobile-menu-utilities"><button type="button" onClick={()=>launch(()=>openAio('How can Auronix Commerce help me?'))}><AuronixMark/>Ask AIO</button><ThemeToggle showLabel/></div>
        <div className="mobile-menu-account"><Link href="/supplier" onClick={onClose}>Become a supplier</Link><Link href="/account" onClick={onClose}>Sign in with Snuzeiiii</Link></div>
      </div>
    </DialogContent>
  </Dialog>;
}
export const MobileNav = MobileMenu;
export default MobileMenu;

