import { Button } from "@/components/Button";
import { Contact } from "@/components/Contact";
import { Journey } from "@/components/Journey";
import { Skills } from "@/components/Skills";
import { Split } from "@/components/Split";
import { profile } from "@/lib/profile";
import { projects } from "@/lib/projects";
import { DIVE, inkAt } from "@/lib/scene/day";

export default function Home() {
  return (
    <main id="main">
      <section className="opening ink-dark" data-ch={0} data-ink="dark">
        <div className="pin">
          <div className="opening-copy" data-copy="opening">
            <h1 className="display">
              {/* The sea spells the name; this is for screen readers, search and browsers without WebGL */}
              <span className="name">Vinira Jayasingha, </span>Computer Science undergraduate in Sri Lanka.
            </h1>
            <p className="lede">
              I work across all of it: websites, mobile and desktop apps, backends, databases, AI and data research.
              Open to internships and junior developer roles.
            </p>
            <div className="actions">
              <Button href="#work">See the work</Button>
              <Button href={profile.cv} download="Vinira-Jayasingha-CV.pdf" quiet>
                Download CV
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="statement ink-dark" data-ch={1} data-ink="dark" aria-label="About">
        <div className="pin">
          <p data-words>
            <Split text="I care about the part of software people actually touch. I take a product from a rough idea to something that runs, and I stay for the small details that make it feel finished." />
          </p>
        </div>
      </section>

      <div id="work">
        {projects.map((p, i) => (
          <section
            key={p.slug}
            className={`project ${i % 2 ? "text-right" : "text-left"} ink-${inkAt(i + 2)}`}
            data-ch={i + 2}
            data-ink={inkAt(i + 2)}
          >
            <div className="pin">
              <div className="project-copy" data-copy>
                <h2 className="display">{p.title}</h2>
                <p className="project-line">{p.line}</p>
                <p className="project-short">{p.short}</p>
                <div className="actions">
                  <Button href={`/projects/${p.slug}`} label={`Read the ${p.title} ${p.ongoing ? "research" : "case study"}`}>
                    {p.ongoing ? "Read about the research" : "Read the case study"}
                  </Button>
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>

      <section className="under ink-light" id="journey" data-ch={DIVE} data-ink="light">
        <div className="under-head">
          <h2 className="display" data-reveal="words">
            <Split text="Below the surface" />
          </h2>
          <p className="lede" data-reveal="blur">
            Study, client work and the products along the way. The deeper you go, the further back.
          </p>
        </div>
        <Journey />
      </section>

      <section className="toolbox ink-light" id="skills" data-ch={DIVE + 1} data-ink="light">
        <h2 className="display" data-reveal="words">
          <Split text="What I build with" />
        </h2>
        <Skills />
      </section>

      <Contact heading="Have something worth building?" atSea />
    </main>
  );
}
