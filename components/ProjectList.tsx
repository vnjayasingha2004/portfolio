"use client";

import Link from "next/link";
import { useState } from "react";
import { chapterOf, projects } from "@/lib/projects";
import { inkAt } from "@/lib/scene/day";

/** Pointing at a project sails the sea behind the page to it. */
export function ProjectList() {
  const [at, setAt] = useState(0);
  const look = (i: number) => {
    setAt(i);
    window.dispatchEvent(new CustomEvent("stage:focus", { detail: i + 2 }));
  };
  return (
    <section className={`index ink-${inkAt(at + 2)}`} data-ink={inkAt(at + 2)} data-focus={2} data-mode="index">
      <h1>Work</h1>
      <ul>
        {projects.map((p, i) => (
          <li key={p.slug} className={i === at ? "is-at" : undefined} style={{ "--i": i } as React.CSSProperties}>
            <Link
              href={`/projects/${p.slug}`}
              onPointerEnter={(e) => e.pointerType === "mouse" && look(i)}
              onFocus={() => look(i)}
              data-chapter={chapterOf(p.slug)}
            >
              {p.title}
            </Link>
          </li>
        ))}
      </ul>
      <p className="index-line">{projects[at].line}</p>
    </section>
  );
}
