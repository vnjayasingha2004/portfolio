"use client";

import Link from "next/link";
import { useState } from "react";
import { projects, type StackGroup } from "@/lib/projects";

const layers: { title: string; groups: StackGroup[] }[] = [
  { title: "Interfaces", groups: ["Frontend"] },
  { title: "Servers and data", groups: ["Backend", "Database"] },
  { title: "Mobile and desktop", groups: ["Mobile", "Desktop"] },
  { title: "Languages, AI and delivery", groups: ["Language", "AI", "Tooling"] },
];

// Features rather than tools; each case study covers them
const features = new Set(["Validation", "Barcode Flow", "Receipt Print", "HTML", "CSS", "Razor Views"]);

type Tool = { name: string; note?: string; slugs: string[] };

const rows = layers.map(({ title, groups }) => {
  const tools = new Map<string, Tool>();
  projects.forEach((p) =>
    p.stack
      .filter((s) => groups.includes(s.group) && !features.has(s.name))
      .forEach((s) => {
        const name = s.name.replace(/ \d+$/, "");
        const tool = tools.get(name) ?? { name, note: s.note, slugs: [] };
        tool.slugs.push(p.slug);
        tools.set(name, tool);
      }),
  );
  // Everyday tools that don't belong to one project
  if (groups.includes("Tooling")) ["Claude Code", "Codex"].forEach((name) => tools.set(name, { name, slugs: [] }));
  return { title, tools: [...tools.values()] };
});

/** Point at a tool to see which projects used it. */
export function Skills() {
  const [tool, setTool] = useState<Tool | null>(null);
  return (
    <div className={`skills${tool ? " has-tool" : ""}`}>
      {rows.map((row, i) => (
        <div className="skill-row" key={row.title} data-row={i % 2 ? 1 : -1}>
          <h3>{row.title}</h3>
          <ul>
            {row.tools.map((t) => (
              <li key={t.name}>
                <button
                  type="button"
                  aria-pressed={tool?.name === t.name}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setTool(t)}
                  onFocus={() => setTool(t)}
                  onClick={() => setTool(t)}
                >
                  {t.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="skill-used" aria-live="polite">
        {tool && !tool.slugs.length ? (
          <>
            <strong>{tool.name}</strong> is one of my everyday tools.
          </>
        ) : tool ? (
          <>
            <strong>{tool.name}</strong> is in{" "}
            {tool.slugs.map((slug, i) => (
              <span key={slug}>
                {i > 0 && (i === tool.slugs.length - 1 ? " and " : ", ")}
                <Link href={`/projects/${slug}`}>{projects.find((p) => p.slug === slug)!.title}</Link>
              </span>
            ))}
            .
          </>
        ) : (
          "Choose a tool to see where I've used it."
        )}
      </p>
    </div>
  );
}
