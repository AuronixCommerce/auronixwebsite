'use client';

import { useEffect, useRef } from 'react';
import './desktop-pointer.css';

const targets = 'a[href],button,summary,[role="button"],[role="link"],[role="tab"]';
const exclude = 'input,select,textarea,[contenteditable]:not([contenteditable="false"]),[disabled],[aria-disabled="true"],[draggable="true"]';

export function DesktopPointer() {
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ring.current;
    if (!el) return;
    const media = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
    const page = document.documentElement;
    let frame = 0;
    let x = 0, y = 0;

    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      el!.removeAttribute('data-visible');
      el!.removeAttribute('data-pressed');
    }
    function follow(event: PointerEvent) {
      const target = event.target;
      if (event.pointerType !== 'mouse' || !(target instanceof Element) ||
          !target.closest(targets) || target.closest(exclude)) {
        reset();
        return;
      }
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        el!.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        el!.setAttribute('data-visible', '');
      });
    }
    function down(event: PointerEvent) {
      follow(event);
      if (event.pointerType === 'mouse') el!.setAttribute('data-pressed', '');
    }
    function up() { el!.removeAttribute('data-pressed'); }

    let stop: AbortController | undefined;
    function sync() {
      stop?.abort();
      reset();
      page.toggleAttribute('data-auronix-pointer', media.matches);
      if (!media.matches) return;
      stop = new AbortController();
      const options = { passive: true, signal: stop.signal };
      document.addEventListener('pointermove', follow, options);
      document.addEventListener('pointerover', follow, options);
      document.addEventListener('pointerdown', down, options);
      window.addEventListener('pointerup', up, options);
      document.addEventListener('pointerleave', reset, options);
      document.addEventListener('pointercancel', reset, options);
      document.addEventListener('scroll', reset, { ...options, capture: true });
      window.addEventListener('blur', reset, options);
    }
    sync();
    media.addEventListener('change', sync);
    return () => {
      stop?.abort();
      reset();
      media.removeEventListener('change', sync);
      page.removeAttribute('data-auronix-pointer');
    };
  }, []);

  return <div className="ac-hover-ring" aria-hidden="true" ref={ring} />;
}
