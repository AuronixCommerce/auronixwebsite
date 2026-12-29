"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { QrCode, X } from "lucide-react";
import styles from "./wechat-contact.module.css";

const card = "/auronix-wechat.jpg";

export function WeChatContact() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        ref={trigger}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <QrCode size={18} aria-hidden /> WeChat
      </button>
      {open &&
        createPortal(
          <dialog
            className={styles.panel}
            aria-label="Add Auronix Commerce on WeChat"
            ref={(node) => {
              if (node && !node.open) node.showModal();
            }}
            onClose={() => {
              setOpen(false);
              trigger.current?.focus();
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget)
                event.currentTarget.close();
            }}
          >
            <div className={styles.sheet}>
              <header className={styles.head}>
                <strong>Connect on WeChat</strong>
                <form method="dialog">
                  <button
                    className={styles.close}
                    aria-label="Close WeChat card"
                  >
                    <X size={20} aria-hidden />
                  </button>
                </form>
              </header>
              <Image
                src={card}
                width={888}
                height={1197}
                loading="eager"
                unoptimized
                className={styles.image}
                alt="Scan to add Auronix Commerce LLC on WeChat"
              />
              <p className={styles.help}>
                On your phone, save this card and open it in the WeChat scanner.
              </p>
              <a
                className={styles.save}
                href={card}
                download="Auronix-WeChat.jpg"
              >
                Save QR card
              </a>
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
