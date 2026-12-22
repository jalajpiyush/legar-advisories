import React, { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  CircleHelp,
  LogIn,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import "./site.css";
const groups = {
  Product: [
    ["Connect your apps", "/integrations"],
    ["Legal workflows", "/workflows"],
    ["Security", "/security"],
    ["Changelog", "/changelog"],
    ["Status", "/status"],
  ],
  Compare: [
    ["Alternatives", "/alternatives"],
    ["Comparisons", "/compare"],
    ["Software guides", "/best"],
  ],
  Company: [
    ["About", "/about"],
    ["Blog", "/blog"],
    ["Partners", "/partners"],
    ["Affiliate program", "/affiliate-program"],
  ],
  Legal: [
    ["Privacy policy", "/privacy-policy"],
    ["Terms of use", "/terms"],
    ["Data processing", "/data-processing"],
    ["Cookie policy", "/cookie-policy"],
    ["Legal disclaimer", "/disclaimer"],
  ],
};
const quick = [
  ["How it works", "/#demo", Workflow],
  ["Security", "/#security", ShieldCheck],
  ["FAQ", "/#questions", CircleHelp],
  ["Blog", "/blog", BookOpen],
  ["Earn", "/affiliate-program", CircleDollarSign],
] as const;
function links(items: string[][]) {
  return items.map(([label, url]) => (
    <a key={url} href={url}>
      {url === "/status" && <i className="status-dot" />}
      {label}
    </a>
  ));
}
export function SiteFooter() {
  return (
    <>
      <div className="site-foot">
        {Object.entries(groups).map(([label, items]) => (
          <div key={label}>
            <b>{label}</b>
            {links(items)}
          </div>
        ))}
      </div>
      <footer>
        <a href="/" className="la-brand">
          <img src="/favicon.svg?v=original" alt="" width="26" />
          Legal Advisories
        </a>
        <a href="/contact">Contact us</a>
        <span>© 2026 Legal Advisories</span>
      </footer>
    </>
  );
}
export function SiteMenu({
  brand,
  actions,
  login,
}: {
  brand: React.ReactNode;
  actions: React.ReactNode;
  login: () => void;
}) {
  const [drawer, show] = useState(false),
    [group, expand] = useState(""),
    [drop, toggle] = useState(false),
    [pin, stick] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    head = useRef<HTMLElement>(null);
  const close = () => {
    show(false);
    toggle(false);
  };
  useEffect(() => {
    const scroll = () => stick(scrollY > 80);
    const outside = (e: Event) => {
      if (!head.current?.contains(e.target as Node)) toggle(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const resize = () => {
      if (innerWidth > 1050) show(false);
      else toggle(false);
    };
    scroll();
    window.addEventListener("scroll", scroll);
    window.addEventListener("resize", resize);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", resize);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    const el = dialog.current!;
    if (drawer) {
      el.showModal();
      document.documentElement.classList.add("menu-shown");
    } else {
      document.documentElement.classList.remove("menu-shown");
      const id = setTimeout(
        () => {
          el.close();
          expand("");
        },
        matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 460,
      );
      return () => clearTimeout(id);
    }
    return () => document.documentElement.classList.remove("menu-shown");
  }, [drawer]);
  return (
    <>
      <header ref={head} className={pin ? "pinned" : ""}>
        <button
          className="burger"
          aria-label="Menu"
          aria-expanded={drawer}
          onClick={() => show(true)}
        >
          <span className="menu-bars" />
        </button>
        <nav>
          <button aria-expanded={drop} onClick={() => toggle(!drop)}>
            Product <ChevronDown size={12} />
          </button>
          {quick.slice(1).map(([label, url]) => (
            <a key={label} href={url} onClick={close}>
              {label}
            </a>
          ))}
          {drop && (
            <div className="product-drop" onClick={close}>
              <a href="/#demo">How it works</a>
              {links(groups.Product)}
              <button onClick={login}>
                Sign in <LogIn size={15} />
              </button>
            </div>
          )}
        </nav>
        {brand}
        {actions}
      </header>
      <dialog
        aria-label="Menu"
        ref={dialog}
        className={"site-drawer " + (drawer ? "revealed" : "")}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (
            e.target === e.currentTarget ||
            (e.target as Element).closest("a")
          )
            close();
        }}
      >
        <button aria-label="Close the menu" className="edge" onClick={close}>
          <span className="menu-bars" />
        </button>
        <div className="drawer-sheet">
          <div className="drawer-title">
            {brand}
            <button
              aria-label="Sign in"
              onClick={() => {
                close();
                setTimeout(login, 470);
              }}
            >
              <LogIn size={16} />
            </button>
          </div>
          <div className="drawer-list">
            <div className="shortcut">
              {quick.map(([label, url, Icon]) => (
                <a key={label} href={url}>
                  <Icon size={15} strokeWidth={1.45} />
                  {label}
                </a>
              ))}
            </div>
            {Object.entries(groups).map(([name, items]) => (
              <div className="fold" key={name}>
                <button
                  aria-expanded={group === name}
                  onClick={(e) => {
                    expand(group === name ? "" : name);
                    e.currentTarget.scrollIntoView({ block: "nearest" });
                  }}
                >
                  {name}
                  <ChevronRight size={15} />
                </button>
                <div inert={group !== name}>
                  <div>{links(items)}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="drawer-bottom" onClick={close}>
            {actions}
          </div>
        </div>
      </dialog>
    </>
  );
}

import { TrustBand } from "./Trust";
export function PublicFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="la public-navigation">
        <SiteMenu
          brand={
            <a href="/" className="la-brand">
              <img src="/favicon.svg?v=original" width="26" alt="" />
              Legal Advisories
            </a>
          }
          actions={
            <div className="buttons">
              <button onClick={() => location.assign("/contact")}>
                Book a demo
              </button>
              <button onClick={() => location.assign("/signup")}>
                Try for free
              </button>
            </div>
          }
          login={() => location.assign("/login")}
        />
      </div>
      <div className="follow-content">
        {children}
        <div className="la">
          <div className="closing night-panel">
            <h2>Try it for free</h2>
            <p>Explore a sample agreement or sign in to your workspace.</p>
            <div className="buttons">
              <button onClick={() => location.assign("/#review")}>
                View sample
              </button>
              <button onClick={() => location.assign("/signup")}>
                Try for free
              </button>
            </div>
            <TrustBand />
          </div>
          <SiteFooter />
        </div>
      </div>
    </>
  );
}
