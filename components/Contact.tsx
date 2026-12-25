import { LAST } from "@/lib/scene/day";
import { profile } from "@/lib/profile";
import { Button } from "./Button";
import { ContactForm } from "./ContactForm";
import { LocalTime } from "./LocalTime";
import { Split } from "./Split";

/** On the homepage this sits over the night sea; on other pages it brings its own night. */
export function Contact({ heading, atSea = false }: { heading: string; atSea?: boolean }) {
  return (
    <footer className={`contact${atSea ? "" : " is-solid"}`} id="contact" data-ink="light" {...(atSea && { "data-ch": LAST })}>
      <div className="contact-grid">
        <div>
          <h2 className="display" data-reveal="words">
            <Split text={heading} />
          </h2>
          <p className="lede" data-reveal="blur">
            I&apos;m open to internships, junior developer roles and freelance product work.
          </p>
          <p className="contact-mail" data-reveal="blur">
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
          </p>
          <ul className="contact-links" data-reveal="blur">
            <li>
              <a href={`tel:${profile.phoneHref}`}>{profile.phoneDisplay}</a>
            </li>
            <li>
              <a href={profile.linkedin} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </li>
            <li>
              <a href={profile.github} target="_blank" rel="noreferrer">
                GitHub
              </a>
            </li>
          </ul>
        </div>
        <div className="contact-side" data-reveal="right">
          <ContactForm />
        </div>
      </div>
      <div className="contact-base">
        <p>
          © {new Date().getFullYear()} {profile.name}
        </p>
        <p>
          It&apos;s <LocalTime /> in Sri Lanka
        </p>
        <Button href={profile.cv} download="Vinira-Jayasingha-CV.pdf" quiet small>
          Download CV
        </Button>
      </div>
    </footer>
  );
}
