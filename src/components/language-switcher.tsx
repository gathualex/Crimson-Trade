"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronUp } from "lucide-react";
import { translateSiteText, type SiteLanguage } from "@/lib/site-translations";

const languages = [
  { code: "en", name: "English", flag: "🇺🇸" },
  { code: "sw", name: "Kiswahili", flag: "🇰🇪" },
  { code: "ar", name: "Arabic", flag: "🇸🇦" },
] as const;

type LanguageCode = SiteLanguage;

const originalText = new WeakMap<Text, { source: string; rendered: string }>();
const originalAttributes = new WeakMap<Element, Map<string, { source: string; rendered: string }>>();

const attributeNames = ["placeholder", "aria-label", "title", "alt"];

function translateTextNode(textNode: Text, language: LanguageCode) {
  const parent = textNode.parentElement;
  if (!parent || parent.closest("[data-no-translate],script,style,noscript,textarea")) return;
  const current = textNode.nodeValue ?? "";
  let original = originalText.get(textNode);
  if (!original || current !== original.rendered) {
    original = { source: current, rendered: current };
    originalText.set(textNode, original);
  }
  const translated = translateSiteText(original.source, language);
  if (translated !== current) textNode.nodeValue = translated;
  original.rendered = translated;
}

function translateElementAttributes(element: Element, language: LanguageCode) {
  if (element.closest("[data-no-translate]")) return;
  let originals = originalAttributes.get(element);
  if (!originals) {
    originals = new Map();
    originalAttributes.set(element, originals);
  }
  for (const name of attributeNames) {
    const value = element.getAttribute(name);
    if (value === null) continue;
    let original = originals.get(name);
    if (!original || value !== original.rendered) {
      original = { source: value, rendered: value };
      originals.set(name, original);
    }
    const translated = translateSiteText(original.source, language);
    if (translated !== value) element.setAttribute(name, translated);
    original.rendered = translated;
  }
}

function translateSubtree(root: Node, language: LanguageCode) {
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root as Text, language);
    return;
  }
  if (!(root instanceof Element) || root.closest("[data-no-translate],script,style,noscript,textarea")) return;

  translateElementAttributes(root, language);
  for (const element of root.querySelectorAll("[placeholder],[aria-label],[title],[alt]")) {
    translateElementAttributes(element, language);
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) translateTextNode(node as Text, language);
}

function applyPageLanguage(language: LanguageCode) {
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  const siteRoot = document.querySelector<HTMLElement>(".site-locale-root");
  if (siteRoot) {
    siteRoot.lang = language;
    siteRoot.dir = language === "ar" ? "rtl" : "ltr";
  }
  translateSubtree(document.documentElement, language);
  siteRoot?.removeAttribute("data-language-pending");
}

export function LanguageSwitcher() {
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [open, setOpen] = useState(false);
  const languageRef = useRef<LanguageCode>("en");
  const hydrationSettled = useRef(false);

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem("crimson-trade-language");
    const cookieLanguage = document.querySelector<HTMLElement>(".site-locale-root")?.lang ?? "en";
    const initialLanguage = languages.some(({ code }) => code === savedLanguage)
      ? savedLanguage as LanguageCode
      : languages.some(({ code }) => code === cookieLanguage)
        ? cookieLanguage as LanguageCode
        : "en";
    languageRef.current = initialLanguage;
    setLanguage(initialLanguage);
    const siteRoot = document.querySelector<HTMLElement>(".site-locale-root");
    if (initialLanguage === "en") siteRoot?.removeAttribute("data-language-pending");
    else siteRoot?.setAttribute("data-language-pending", "true");
    document.cookie = `crimson-trade-language=${initialLanguage}; path=/; max-age=31536000; samesite=lax`;
    const pending = new Map<Node, "subtree" | "text" | "attributes">();
    let mutationTimer: number | undefined;
    const observer = new MutationObserver((records) => {
      if (!hydrationSettled.current) return;
      for (const record of records) {
        if (record.type === "characterData") {
          pending.set(record.target, "text");
        } else if (record.type === "attributes") {
          pending.set(record.target, "attributes");
        } else if (record.type === "childList") {
          for (const addedNode of record.addedNodes) pending.set(addedNode, "subtree");
        }
      }
      window.clearTimeout(mutationTimer);
      mutationTimer = window.setTimeout(() => {
        const currentLanguage = languageRef.current;
        for (const [node, kind] of pending) {
          if (kind === "text" && node instanceof Text) translateTextNode(node, currentLanguage);
          else if (kind === "attributes" && node instanceof Element) translateElementAttributes(node, currentLanguage);
          else if (kind === "subtree") translateSubtree(node, currentLanguage);
        }
        pending.clear();
      }, 250);
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["placeholder", "aria-label", "title", "alt"],
    });
    let hydrationTimer: number | undefined;
    const settleHydration = () => {
      hydrationTimer = window.setTimeout(() => {
      hydrationSettled.current = true;
      applyPageLanguage(languageRef.current);
      }, 1200);
    };
    if (document.readyState === "complete") settleHydration();
    else window.addEventListener("load", settleHydration, { once: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("load", settleHydration);
      window.clearTimeout(hydrationTimer);
      window.clearTimeout(mutationTimer);
    };
  }, []);

  function applyLanguage(code: LanguageCode) {
    const direction = code === "ar" ? "rtl" : "ltr";
    languageRef.current = code;
    setLanguage(code);
    window.localStorage.setItem("crimson-trade-language", code);
    document.cookie = `crimson-trade-language=${code}; path=/; max-age=31536000; samesite=lax`;
    if (hydrationSettled.current) {
      document.documentElement.lang = code;
      document.documentElement.dir = direction;
      applyPageLanguage(code);
    }
  }

  const selectedLanguage = languages.find(({ code }) => code === language) ?? languages[0];

  return (
    <div
      data-no-translate
      className={`language-switcher${open ? " is-open" : ""}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <div className="language-options" role="menu" aria-label="Choose website language">
        {languages.map((option) => (
          <button
            className="language-option"
            type="button"
            role="menuitemradio"
            key={option.code}
            aria-checked={language === option.code}
            onClick={() => {
              applyLanguage(option.code);
              setOpen(false);
            }}
          >
            <span className="language-flag" aria-hidden="true">{option.flag}</span>
            <span>{option.name}</span>
            {language === option.code && <Check size={16} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <button
        className="language-current"
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <span className="language-flag" aria-hidden="true">{selectedLanguage.flag}</span>
        <span>{selectedLanguage.name}</span>
        <ChevronUp className="language-chevron" size={17} aria-hidden="true" />
      </button>
    </div>
  );
}
