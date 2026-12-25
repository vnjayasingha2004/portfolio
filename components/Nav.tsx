"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { profile } from "@/lib/profile";
import { Button } from "./Button";
import { Logo } from "./Logo";
import { Sound } from "./Sound";
import { getLenis } from "./Stage";

const links = [
  { href: "/#work", label: "Work" },
  { href: "/#journey", label: "Journey" },
  { href: "/#skills", label: "Skills" },
  { href: "/#contact", label: "Contact" },
];

export function Nav() {
  const pathname = usePathname();
  const [ink, setInk] = useState("dark");
  const [hidden, setHidden] = useState(false);

  // Take the ink of whatever is under the bar, and step aside while reading down the page
  useEffect(() => {
    let frame = 0;
    let lastY = window.scrollY;
    const update = () => {
      frame = 0;
      let next = "dark";
      document.querySelectorAll<HTMLElement>("[data-ink]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top <= 34 && r.bottom > 34) next = el.dataset.ink!;
      });
      setInk(next);
      const y = window.scrollY;
      if (Math.abs(y - lastY) > 4) {
        setHidden(y > 200 && y > lastY);
        lastY = y;
      }
    };
    const ask = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    const watch = new MutationObserver(ask);
    watch.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-ink"] });
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, [pathname]);

  const go = (e: React.MouseEvent, hash: string) => {
    if (pathname !== "/") return;
    const target = hash ? document.querySelector<HTMLElement>(hash) : null;
    if (hash && !target) return;
    e.preventDefault();
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(target ?? 0, { duration: 2.2 });
    else window.scrollTo(0, target ? target.getBoundingClientRect().top + window.scrollY : 0);
    history.replaceState(null, "", hash ? `/${hash}` : "/");
  };

  return (
    <header className={`nav ink-${ink}${hidden ? " is-hidden" : ""}`}>
      <Link href="/" className="nav-mark" aria-label={`${profile.name}, home`} onClick={(e) => go(e, "")}>
        <Logo />
      </Link>
      <nav aria-label="Primary">
        {links.map((l) => (
          <Link key={l.href} href={l.href} onClick={(e) => go(e, l.href.slice(1))}>
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="nav-end">
        <Sound />
        <Button href={profile.cv} download="Vinira-Jayasingha-CV.pdf" small label="Download CV, PDF, one page">
          CV
        </Button>
      </div>
    </header>
  );
}
