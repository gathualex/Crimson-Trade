"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const preferenceKey = "crimsontrendz-home-condition-popup";
const showDelayMs = 3500;

type PopupPreference = "always" | "never";

export function HomeConditionPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (window.localStorage.getItem(preferenceKey) === "never") return;

    const timer = window.setTimeout(() => setIsOpen(true), showDelayMs);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        return;
      }

      if (event.key !== "Tab") return;
      const buttons = dialogRef.current?.querySelectorAll<HTMLButtonElement>(
        "button:not([disabled])",
      );
      if (!buttons?.length) return;

      const firstButton = buttons[0];
      const lastButton = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === firstButton) {
        event.preventDefault();
        lastButton.focus();
      } else if (!event.shiftKey && document.activeElement === lastButton) {
        event.preventDefault();
        firstButton.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  function choosePreference(preference: PopupPreference) {
    window.localStorage.setItem(preferenceKey, preference);
    setIsOpen(false);
  }

  if (!isOpen) return null;

  return (
    <div className="home-condition-popup-backdrop">
      <div
        ref={dialogRef}
        className="home-condition-popup"
        role="dialog"
        aria-modal="true"
        aria-labelledby="home-condition-popup-title"
        aria-describedby="home-condition-popup-disclaimer"
      >
        <header className="home-condition-popup-header">
          <div>
            <span className="eyebrow">CRIMSONTRENDZ · CUSTOMER INFORMATION</span>
            <h2 id="home-condition-popup-title">Minoxidil information</h2>
          </div>
          <button
            ref={closeButtonRef}
            className="home-condition-popup-close"
            type="button"
            aria-label="Close information"
            onClick={() => setIsOpen(false)}
          >
            <span aria-hidden="true">&times;</span>
          </button>
        </header>

        <Image
          className="home-condition-popup-image"
          src="/images/home-minoxidil-conditions.jpeg"
          width={768}
          height={768}
          alt="Promotional infographic showing hair and scalp conditions alongside a Kirkland Minoxidil bottle"
          sizes="(max-width: 700px) 90vw, 640px"
        />

        <p id="home-condition-popup-disclaimer" className="home-condition-popup-disclaimer">
          This promotional graphic is not an FDA endorsement. Approved uses vary by product and
          country. Follow the product label and consult a qualified healthcare professional before
          using minoxidil for any condition shown outside that label.
        </p>

        <div className="home-condition-popup-actions">
          <button
            className="button button-outline"
            type="button"
            onClick={() => choosePreference("never")}
          >
            Don&apos;t show again
          </button>
          <button
            className="button button-primary"
            type="button"
            onClick={() => choosePreference("always")}
          >
            Show every visit
          </button>
        </div>
        <p className="home-condition-popup-hint">
          Closing this window dismisses it for now. It will appear again on your next homepage visit.
        </p>
      </div>
    </div>
  );
}
