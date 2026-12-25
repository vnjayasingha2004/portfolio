import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/Button";
import { Contact } from "@/components/Contact";
import { Split } from "@/components/Split";
import { chapterOf, getNextProject, getProject, projects, small } from "@/lib/projects";
import { HOURS, inkAt } from "@/lib/scene/day";

type PageProps = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps) {
  const project = getProject((await params).slug);
  if (!project) return { title: "Project not found" };
  return { title: `${project.title} by Vinira Jayasingha`, description: project.short };
}

export default async function ProjectPage({ params }: PageProps) {
  const project = getProject((await params).slug);
  if (!project) notFound();
  const chapter = chapterOf(project.slug);
  const next = getNextProject(project.slug);
  const nextHour = HOURS[chapterOf(next.slug)];

  return (
    <main id="main" key={project.slug}>
      <section className={`case-top ink-${inkAt(chapter)}`} data-ink={inkAt(chapter)} data-focus={chapter} data-mode="case">
        <h1 className="display">{project.title}</h1>
        <p className="case-line">{project.line}</p>
      </section>

      <div className="paper ink-dark" data-ink="dark">
        <section className="case-intro">
          <p className="case-summary" data-reveal="blur">
            {project.summary}
          </p>
          <dl className="case-facts" data-reveal="blur">
            <div>
              <dt>Type</dt>
              <dd>{project.type}</dd>
            </div>
            <div>
              <dt>Year</dt>
              <dd>{project.year}</dd>
            </div>
            <div>
              <dt>My part</dt>
              <dd>{project.role}</dd>
            </div>
          </dl>
          <div className="actions">
            {project.links.length ? (
              project.links.map((l, i) => (
                <Button key={l.href} href={l.href} quiet={i > 0}>
                  {l.label}
                </Button>
              ))
            ) : (
              <p>
                {project.ongoing
                  ? "The research is still running, so the code is private for now."
                  : "The code belongs to the client, so it isn't public."}
              </p>
            )}
          </div>
        </section>

        <section className="case-story">
          <div>
            <h2 data-reveal="words">
              <Split text="The problem" />
            </h2>
            <p data-reveal="blur">{project.problem}</p>
          </div>
          <div>
            <h2 data-reveal="words">
              <Split text="My approach" />
            </h2>
            <p data-reveal="blur">{project.approach}</p>
          </div>
        </section>

        <section className={`case-shots is-${project.device}`} aria-label="Screenshots">
          {project.images.map((img, i) => (
            <figure key={img.src} data-reveal={i % 2 ? "right" : "left"}>
              <img
                src={img.src}
                srcSet={`${small(img.src)} ${project.device === "web" ? 1280 : 800}w, ${img.src} ${img.w}w`}
                sizes={project.device === "web" ? "(max-width: 760px) 100vw, 86vw" : "(max-width: 760px) 50vw, 21rem"}
                width={img.w}
                height={img.h}
                alt={img.alt}
                loading="lazy"
              />
            </figure>
          ))}
        </section>

        <section className="case-does">
          <h2 data-reveal="words">
            <Split text="What it does" />
          </h2>
          <ul>
            {project.highlights.map((h) => (
              <li key={h} data-reveal="blur">
                {h}
              </li>
            ))}
          </ul>
        </section>

        <section className="case-built">
          <div>
            <h2 data-reveal="words">
              <Split text="How it's built" />
            </h2>
            {project.architecture.map((note) => (
              <p key={note} data-reveal="blur">
                {note}
              </p>
            ))}
          </div>
          <dl data-reveal="blur">
            {project.stack.map((s) => (
              <div key={s.name}>
                <dt>{s.name}</dt>
                <dd>{s.note}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="case-result">
          <h2 data-reveal="words">
            <Split text={project.ongoing ? "Where it stands" : "The result"} />
          </h2>
          <p data-reveal="blur">{project.result}</p>
        </section>
      </div>

      <Link
        href={`/projects/${next.slug}`}
        className={`next ink-${inkAt(chapterOf(next.slug))}`}
        data-ink={inkAt(chapterOf(next.slug))}
        style={{ "--zenith": nextHour.zenith, "--mid": nextHour.mid, "--horizon": nextHour.horizon } as React.CSSProperties}
      >
        <span>Next project</span>
        <strong className="display">{next.title}</strong>
        <img src={small(next.images[0].src)} alt="" width={next.images[0].w} height={next.images[0].h} loading="lazy" className={`is-${next.device}`} />
      </Link>

      <Contact heading="Like what you see?" />
    </main>
  );
}
