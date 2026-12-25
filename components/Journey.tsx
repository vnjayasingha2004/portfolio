// From Vinira's CV. The dive goes down through time.
const stops: { when: string; title: string; place: string; text: string; link?: { label: string; href: string } }[] = [
  {
    when: "Now",
    title: "Final-year research: MedFind",
    place: "NSBM Green University",
    text: "Building a medicine ordering platform for Sri Lanka, and studying when a stockout warning can be trusted.",
  },
  {
    when: "2026 to now",
    title: "Active developer, Laksana Jewellery",
    place: "Private jeweller in Galle Fort, Sri Lanka",
    text: "I look after the jeweller's live website: the catalogue, the bespoke gallery, new pieces and the design of its pages.",
    link: { label: "laksanajewellery.com", href: "https://www.laksanajewellery.com" },
  },
  {
    when: "2025 to 2026",
    title: "Product projects",
    place: "Lakeside, RIDE, SprintFlow AI, BlindMatch PAS, LawPoint and SafeSound",
    text: "Web, mobile and AI-assisted products built from the database up: sign-in, roles, APIs and the interface.",
  },
  {
    when: "2025",
    title: "First paying client",
    place: "Sumith Hardware",
    text: "Built and sold an offline point of sale with barcode billing, receipt printing, cash drawer support and local storage.",
  },
  {
    when: "2024 to 2027",
    title: "BSc in Computer Science",
    place: "NSBM Green University, affiliated with the University of Plymouth",
    text: "Studying software engineering across web, mobile and desktop.",
  },
  {
    when: "Alongside",
    title: "Events subcommittee member",
    place: "CSSL GenZ Chapter, NSBM Green University",
    text: "Helping plan and run events for computing students.",
  },
  {
    when: "Certified",
    title: "AI Foundations Associate",
    place: "And EF SET English, 71/100 (C2 Proficient)",
    text: "",
  },
];

export function Journey() {
  return (
    <ol className="journey">
      {stops.map((s) => (
        <li key={s.title} data-reveal="blur">
          <p className="when">{s.when}</p>
          <div>
            <h3>{s.title}</h3>
            <p className="place">{s.place}</p>
            {s.text && <p>{s.text}</p>}
            {s.link && (
              <p>
                <a href={s.link.href} target="_blank" rel="noreferrer">
                  {s.link.label}
                </a>
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
