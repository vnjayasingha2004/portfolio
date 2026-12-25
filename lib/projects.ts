export type StackGroup = "Frontend" | "Backend" | "Database" | "Mobile" | "Desktop" | "AI" | "Security" | "Tooling" | "Language";

export type StackItem = { name: string; group: StackGroup; note?: string };
export type ProjectLink = { label: string; href: string };
export type ProjectImage = { src: string; w: number; h: number; alt: string };

export type Project = {
  slug: string;
  title: string;
  /** One sentence for the homepage */
  line: string;
  type: string;
  year: string;
  role: string;
  summary: string;
  short: string;
  problem: string;
  approach: string;
  result: string;
  stack: StackItem[];
  highlights: string[];
  architecture: string[];
  images: ProjectImage[];
  /** "web" for wide screenshots, "phone" for a pair of tall ones */
  device: "web" | "phone";
  /** A short, silent recording of the opening, played on the screen in the sea */
  film?: string;
  links: ProjectLink[];
  /** Still being worked on: no results or public code yet */
  ongoing?: boolean;
};

/** The lighter copy of a screenshot or film, for small screens. */
export const small = (src: string) => src.replace(/\.(webp|mp4)$/, "-m.$1");

/** In the order the boat reaches them, from morning to sunset. */
export const projects: Project[] = [
  {
    slug: "medfind",
    device: "web",
    film: "/film/medfind.mp4",
    ongoing: true,
    title: "MedFind",
    line: "Research in progress: can a stock warning know when not to trust itself?",
    type: "Final-year research project",
    year: "2026 to 2027, ongoing",
    role: "Everything: research, product design, engineering",
    summary:
      "A medicine ordering platform for Sri Lanka, and a study behind it. Someone searches for a medicine and sees which pharmacies have it and how fresh that news is. The research asks what to do when the stock record itself is wrong.",
    short:
      "My final-year project: a medicine ordering platform for Sri Lanka, and a study of when pharmacy stock records can be believed.",
    problem:
      "People go from pharmacy to pharmacy looking for one medicine. An online stock list only helps if it is right, and stock records are often late, missing or wrong. A warning built on a bad record sounds just as sure as a good one.",
    approach:
      "The system gives one of three answers: a warning, an OK, or check the shelf because the record can't be trusted. I train and compare models on real, public stock records from about 1,400 clinics in Sierra Leone, always against simple rules, and always testing on months the model hasn't seen. The platform is built alongside, so the answer has somewhere to live.",
    result:
      "Still in progress. A first study on made-up data is finished, and the study on real clinic records is under way. The final test is written and stays sealed until the method is fixed, so there are no results to show here yet. The project finishes in 2027.",
    stack: [
      { name: "Python", group: "Language", note: "Research code" },
      { name: "pandas", group: "AI", note: "Cleaning stock records" },
      { name: "scikit-learn", group: "AI", note: "Models and comparisons" },
      { name: "Jupyter", group: "AI", note: "Research notebooks" },
      { name: "TypeScript", group: "Language", note: "Every app and service" },
      { name: "Next.js 16", group: "Frontend", note: "Customer site and pharmacy workspace" },
      { name: "React", group: "Frontend", note: "Interfaces" },
      { name: "Fastify", group: "Backend", note: "APIs" },
      { name: "PostgreSQL", group: "Database", note: "Stock, orders, row-level security" },
      { name: "Electron", group: "Desktop", note: "Windows till" },
    ],
    highlights: [
      "Medicine search that says how fresh each pharmacy's stock news is",
      "Ordering for pickup or delivery, with prescriptions checked by a pharmacist",
      "A pharmacy workspace for batches, expiry dates, sales, returns and staff",
      "A Windows till for the shop counter",
      "A stock warning that can answer: check the shelf first",
    ],
    architecture: [
      "The customer site, the pharmacy workspace and the till share one set of rules for money, stock and validation.",
      "Stock only changes through receipts, sales, returns and recorded adjustments, so every number has a history.",
      "PostgreSQL row-level security keeps each pharmacy's data to itself, inside the database.",
      "The research data is split by time: models learn from earlier months and are judged on later ones.",
    ],
    images: [
      { src: "/work/medfind-1.webp", w: 2560, h: 1440, alt: "MedFind home page with a medicine search" },
      { src: "/work/medfind-2.webp", w: 2560, h: 1440, alt: "MedFind list of pharmacies with confirmed and reported stock, shown with test data" },
      { src: "/work/medfind-3.webp", w: 2560, h: 1440, alt: "MedFind medicines page, shown with test data" },
    ],
    links: [],
  },
  {
    slug: "lakeside-restaurant",
    device: "web",
    film: "/film/lakeside.mp4",
    title: "Lakeside",
    line: "Walk into the restaurant before you book the table.",
    type: "Restaurant ordering and reservations",
    year: "2026",
    role: "Interface, API and live updates, in a university group project",
    summary:
      "A website for Lakeside, a Sri Lankan restaurant concept by the lake in Colombo. Guests browse the menu, order takeaway or delivery, and choose their table inside a 3D dining room. Staff see bookings and orders change live.",
    short:
      "Ordering, delivery tracking and table booking for a Sri Lankan restaurant, with a 3D dining room you can walk into and live screens for the kitchen and riders.",
    problem:
      "A restaurant runs on many people seeing the same thing at once: the guest, the kitchen, the rider and the manager. A booking form and a menu page don't cover that.",
    approach:
      "Every order and booking is one live record. Socket.IO pushes each change to the kitchen, the rider and the guest's tracking page, and database transactions guard orders and bookings. For guests, booking a table means walking into the room and picking one.",
    result:
      "A complete ordering and reservations system, from the menu to the rider's map, checked by automated tests on every pull request.",
    stack: [
      { name: "React", group: "Frontend", note: "Guest and staff screens" },
      { name: "TypeScript", group: "Language", note: "Client and server" },
      { name: "three.js", group: "Frontend", note: "3D dining room" },
      { name: "GSAP", group: "Frontend", note: "Motion" },
      { name: "Node.js", group: "Backend", note: "API runtime" },
      { name: "Express", group: "Backend", note: "HTTP API" },
      { name: "Socket.IO", group: "Backend", note: "Live orders and bookings" },
      { name: "MongoDB", group: "Database", note: "Orders, menu and tables" },
      { name: "GitHub Actions", group: "Tooling", note: "Checks and releases" },
    ],
    highlights: [
      "Takeaway and delivery ordering with live tracking",
      "Table booking from a 3D dining room or a floor plan",
      "Kitchen, bookings, rider and admin screens",
      "Card payments through PayHere, with refunds",
      "Email sign-in codes and role-based access",
    ],
    architecture: [
      "The React client reaches everything through one Express API; Socket.IO carries the live updates.",
      "MongoDB runs as a replica set so bookings and orders can use transactions.",
      "Card details are typed on PayHere's own page and never reach the server. The kitchen only sees an online order once it is paid.",
      "GitHub Actions lints, tests and builds the client and server on every pull request.",
    ],
    images: [
      { src: "/work/lakeside-1.webp", w: 2560, h: 1440, alt: "Lakeside home page at dusk by the lake" },
      { src: "/work/lakeside-2.webp", w: 2560, h: 1440, alt: "Lakeside booking page at the door of the 3D dining room" },
      { src: "/work/lakeside-3.webp", w: 2560, h: 1440, alt: "Lakeside kitchen screen with sample orders" },
    ],
    links: [{ label: "View repository", href: "https://github.com/vnjayasingha2004/Restaurant--Ordering--System" }],
  },
  {
    slug: "ride-energy-drink",
    device: "web",
    film: "/film/ride.mp4",
    title: "RIDE",
    line: "A concept site where every flavour changes the weather.",
    type: "Concept website, not the official site",
    year: "2026",
    role: "Concept, design and build",
    summary:
      "A concept website for RIDE, the Sri Lankan energy drink. The logo fills up like a can being poured, then the page scrolls through four flavours, and each one floods the whole screen with its own colour. It is a personal project, not made for or connected to the brand.",
    short:
      "A concept website for the Sri Lankan energy drink. The logo pours itself full, then each flavour floods the screen with its own colour.",
    problem:
      "A drink has a few seconds to make someone want it. Four small product photos on a white page say what the flavours are, but not how any of them feels.",
    approach:
      "One can stays on screen and the world around it changes. Scrolling swaps the flavour, the background, the name and the fruit or ice floating by. The drops and ice cubes in the opening bend the headline behind them, the way real glass and water would.",
    result:
      "A finished single-page site with a flavour showcase, nutrition facts, everyday moments and questions. Phones get a simpler version that scrolls natively, and it respects reduced motion.",
    stack: [
      { name: "JavaScript", group: "Language", note: "Showcase, loader and refraction" },
      { name: "HTML and CSS", group: "Frontend", note: "No framework, no build step" },
      { name: "Lenis", group: "Frontend", note: "Smooth scrolling" },
      { name: "Blender", group: "Tooling", note: "Water drops on the cans, ice and fruit" },
      { name: "GitHub Actions", group: "Tooling", note: "Checks on every pull request" },
    ],
    highlights: [
      "A loading screen where the logo fills with liquid",
      "Four flavours that take over the whole page as you scroll",
      "Ice and water drops that bend the headline behind them",
      "Its own lighter version for phones",
    ],
    architecture: [
      "One static page. The flavours live in a single list, and the showcase, thumbnails and product tiles are all built from it, so a new flavour is one new entry.",
      "One animation loop drives the can, the floating objects, the refraction and the colour of the menu.",
      "The ice, drops and fruit are 3D models rendered to images in Blender, so the page looks three-dimensional without loading a 3D engine.",
      "The RIDE name, logo and can designs belong to their owners.",
    ],
    images: [
      { src: "/work/ride-1.webp", w: 2560, h: 1440, alt: "RIDE concept home page: Get charged, stay charged, with a blue can and ice cubes" },
      { src: "/work/ride-2.webp", w: 2560, h: 1440, alt: "Red Berry flavour filling the page with red, with raspberries and cherries around the can" },
      { src: "/work/ride-3.webp", w: 2560, h: 1440, alt: "The four RIDE flavours side by side" },
    ],
    links: [{ label: "View repository", href: "https://github.com/vnjayasingha2004/ride-concept-website" }],
  },
  {
    slug: "sprintflow-ai",
    device: "web",
    title: "SprintFlow AI",
    line: "Describe a project, get a plan you can work from.",
    type: "Full-stack SaaS",
    year: "2026",
    role: "Product engineering, auth, AI workflow, UI system",
    summary:
      "A modern SaaS-style planning platform that turns prompts, files, and saved documents into structured projects, tasks, and detail pages with AI assistance.",
    short:
      "An AI planning workspace with protected accounts, generated plans, saved documents, project boards, and task-level AI support.",
    problem:
      "Planning tools often make users do the hard work before they see value. SprintFlow AI starts from messy input and converts it into a usable project structure quickly.",
    approach:
      "I designed the product around one core moment: describe the project, receive a usable plan, then refine it inside a dashboard. The app separates authentication, generation, project ownership, document storage, and task discussion into clear flows.",
    result:
      "A polished full-stack project that demonstrates product thinking, protected data flows, AI integration, responsive UI, and real-world SaaS patterns.",
    stack: [
      { name: "Next.js 16", group: "Frontend", note: "App Router interface" },
      { name: "TypeScript", group: "Language", note: "Typed product logic" },
      { name: "React", group: "Frontend", note: "Composable dashboard UI" },
      { name: "Tailwind CSS", group: "Frontend", note: "Design system styling" },
      { name: "Supabase", group: "Backend", note: "Auth and data" },
      { name: "PostgreSQL", group: "Database", note: "Project storage" },
      { name: "Gemini AI", group: "AI", note: "Planning assistant" },
      { name: "Route Guards", group: "Security", note: "Protected workspaces" },
    ],
    highlights: [
      "Protected authentication with Supabase Auth",
      "AI planner from prompt, uploaded file, or saved document",
      "Task detail page with built-in AI chat",
      "User-owned projects, tasks, documents, and storage",
      "Dashboard analytics, project boards, and responsive UI",
    ],
    architecture: [
      "Auth boundary keeps every project attached to the signed-in user.",
      "Planner flow converts user input into a structured project model.",
      "Task pages work as focused workspaces instead of static detail screens.",
      "The UI is intentionally SaaS-like: simple navigation, fast scanning, and strong empty states.",
    ],
    images: [
      { src: "/work/sprintflow-1.webp", w: 2512, h: 1292, alt: "SprintFlow AI dashboard with workspace progress and task counts" },
      { src: "/work/sprintflow-2.webp", w: 2495, h: 1281, alt: "SprintFlow AI project board" },
    ],
    links: [
      { label: "Open the app", href: "https://sprintflow-ai-rho.vercel.app" },
      { label: "View repository", href: "https://github.com/vnjayasingha2004/sprintflow-ai" },
    ],
  },
  {
    slug: "offline-hardware-pos",
    device: "web",
    title: "Hardware POS",
    line: "A till that keeps selling when the internet is down.",
    type: "Desktop product",
    year: "2025",
    role: "Desktop engineering, inventory workflow, offline-first architecture",
    summary:
      "An offline desktop POS system designed for a hardware business with billing, local inventory management, barcode checkout, and receipt printing.",
    short:
      "A desktop point of sale I built and sold to Sumith Hardware: barcode billing, stock, receipts and the cash drawer, all stored locally.",
    problem:
      "The business needed a practical system that could run locally, continue working offline, and support everyday checkout and stock management without complexity.",
    approach:
      "I designed it as an offline-first desktop app with local SQLite storage, barcode-based cart flow, inventory tracking, receipt printing, and safe Electron boundaries.",
    result:
      "A client-ready product that shows I can build software for real business constraints, not just public demo projects.",
    stack: [
      { name: "Electron", group: "Desktop", note: "Desktop shell" },
      { name: "JavaScript", group: "Language", note: "Application logic" },
      { name: "HTML", group: "Frontend", note: "Interface structure" },
      { name: "CSS", group: "Frontend", note: "Desktop UI" },
      { name: "SQLite", group: "Database", note: "Offline storage" },
      { name: "Barcode Flow", group: "Desktop", note: "Checkout speed" },
      { name: "Receipt Print", group: "Desktop", note: "Business output" },
      { name: "IPC Bridge", group: "Security", note: "Safe desktop boundary" },
    ],
    highlights: [
      "Offline-first billing and inventory tracking",
      "Barcode workflow, cart totals, and local SQLite storage",
      "Auto receipt printing and cash drawer support",
      "Secure Electron preload.js and IPC bridge approach",
    ],
    architecture: [
      "Local-first storage keeps the business operational without internet dependency.",
      "Checkout is optimized around speed: scan, quantity, cart, receipt.",
      "Electron IPC boundaries keep privileged actions away from the renderer layer.",
      "The project is presented as a private client build rather than a public repository.",
    ],
    images: [
      { src: "/work/pos-1.webp", w: 2560, h: 1352, alt: "POS checkout with a barcode field, cart and totals" },
      { src: "/work/pos-2.webp", w: 2560, h: 1354, alt: "POS dashboard" },
    ],
    links: [],
  },
  {
    slug: "blindmatch-pas",
    device: "web",
    title: "BlindMatch PAS",
    line: "Project approvals where nobody sees a name too early.",
    type: "Enterprise-style web platform",
    year: "2025",
    role: "Backend, role workflows, secure proposal management",
    summary:
      "A project approval system for students, supervisors, module leaders, and admins with blind proposal submission, dashboards, validation, and secure review workflows.",
    short:
      "An academic proposal approval platform with role-separated dashboards and blind review workflows.",
    problem:
      "Project approval workflows become difficult to manage when every role needs different access, different actions, and a traceable review process.",
    approach:
      "I built the platform around role clarity. Each user type gets a dashboard and workflow tailored to their responsibility while the system keeps authentication and authorization strict.",
    result:
      "A practical ASP.NET Core project showing enterprise workflow design, secure data handling, validation, and multi-role product structure.",
    stack: [
      { name: "ASP.NET Core MVC", group: "Backend", note: "Application framework" },
      { name: "C#", group: "Language", note: "Backend application language" },
      { name: "SQL Server", group: "Database", note: "Relational database and queries" },
      { name: "Entity Framework", group: "Backend", note: "ORM and data access" },
      { name: "Identity", group: "Security", note: "Authentication and authorization" },
      { name: "Razor Views", group: "Frontend", note: "Role dashboards" },
      { name: "Validation", group: "Security", note: "Proposal checks" },
    ],
    highlights: [
      "Role-based dashboards for Student, Supervisor, Module Leader, and System Admin",
      "Blind proposal submission and review workflow",
      "Secure authentication and authorization with ASP.NET Core Identity",
      "Proposal attachments, validation, and admin oversight",
    ],
    architecture: [
      "Role separation is the main product rule, not just a UI feature.",
      "Proposal state changes are designed as a workflow rather than a simple CRUD table.",
      "Identity handles secure access while controllers keep review actions explicit.",
      "Dashboards surface only the actions relevant to each role.",
    ],
    images: [
      { src: "/work/blindmatch-1.webp", w: 2509, h: 1284, alt: "BlindMatch PAS supervisor dashboard with the anonymous review queue" },
      { src: "/work/blindmatch-2.webp", w: 2502, h: 1228, alt: "BlindMatch PAS student dashboard" },
    ],
    links: [
      { label: "View repository", href: "https://github.com/vnjayasingha2004/BlindMatchPAS" },
    ],
  },
  {
    slug: "lawpoint",
    device: "phone",
    title: "LawPoint",
    line: "Find a lawyer, book them, keep the case in one place.",
    type: "Mobile app",
    year: "2025",
    role: "Mobile app, API and database",
    summary:
      "A legal-services mobile platform for finding a lawyer, booking an appointment, following a case and sharing documents, with legal guidance in more than one language.",
    short:
      "A Flutter app and Express API for lawyer discovery, bookings, encrypted messaging and a legal document locker.",
    problem:
      "Legal help can feel hard to access because people need trust, availability, clear communication, and document handling in one place.",
    approach:
      "I treated LawPoint like a service marketplace with trust at the center: an admin checks each lawyer before clients see them, sign-in uses verification and reset codes, and messages are encrypted.",
    result:
      "A working client and lawyer app on its own API and PostgreSQL database, covering the path from first search to a tracked case.",
    stack: [
      { name: "Flutter", group: "Mobile", note: "Cross-platform app" },
      { name: "Dart", group: "Language", note: "Mobile logic" },
      { name: "Node.js", group: "Backend", note: "API runtime" },
      { name: "Express", group: "Backend", note: "HTTP API" },
      { name: "PostgreSQL", group: "Database", note: "Accounts, bookings and cases" },
    ],
    highlights: [
      "Lawyer discovery and appointment booking",
      "Case tracking and document sharing in a legal locker",
      "Encrypted client and lawyer messaging",
      "Verification and password reset codes",
      "Admin workflow for verifying lawyers",
    ],
    architecture: [
      "A Flutter client talks to an Express API; PostgreSQL holds the records.",
      "Clients and lawyers have separate accounts and see different actions.",
      "Lawyers go through an admin verification step.",
      "A knowledge hub carries multilingual legal guidance alongside the booking flow.",
    ],
    images: [
      { src: "/work/lawpoint-1.webp", w: 1280, h: 2856, alt: "LawPoint home screen" },
      { src: "/work/lawpoint-2.webp", w: 1280, h: 2856, alt: "LawPoint appointment booking screen" },
    ],
    links: [{ label: "View repository", href: "https://github.com/vnjayasingha2004/Lawpoint_App" }],
  },
  {
    slug: "safesound",
    device: "phone",
    title: "SafeSound",
    line: "Your phone, listening out for your hearing.",
    type: "Mobile app",
    year: "2025",
    role: "Mobile app and on-device sound detection",
    summary:
      "A real-time noise-monitoring app that estimates unsafe exposure levels and gives practical hearing-safety guidance.",
    short:
      "A Flutter app that measures the noise around you, recognises the kind of place you're in and tells you when it's time to step away.",
    problem:
      "Loud places do their damage quietly. Most people have no idea how loud a room is, or how long they can safely stay in it.",
    approach:
      "The live monitor puts one number first, then answers the next questions: how risky is this, how long is safe, and what should I do. Sound-scene detection runs on the phone itself.",
    result:
      "A mobile app that turns a microphone reading into advice, with history and trends for looking back.",
    stack: [
      { name: "Flutter", group: "Mobile", note: "Cross-platform app" },
      { name: "Dart", group: "Language", note: "App logic" },
      { name: "TensorFlow Lite", group: "AI", note: "Sound-scene detection on the phone" },
      { name: "Google Maps", group: "Mobile", note: "Location tagging" },
    ],
    highlights: [
      "Live decibel reading with an exposure estimate",
      "Sound-scene detection",
      "Session history and trend dashboards",
      "CSV export and location tagging",
      "Personal threshold settings",
    ],
    architecture: [
      "Microphone readings feed the live monitor and the exposure score.",
      "A TensorFlow Lite model classifies the sound scene on the device.",
      "Local notifications warn when exposure gets too high.",
      "Sessions can be exported as CSV and shared.",
    ],
    images: [
      { src: "/work/safesound-1.webp", w: 1280, h: 2856, alt: "SafeSound live monitor reading 72 decibels" },
      { src: "/work/safesound-2.webp", w: 1280, h: 2856, alt: "SafeSound dashboard" },
    ],
    links: [{ label: "View repository", href: "https://github.com/vnjayasingha2004/safesound-app" }],
  },
];

/** Chapter of the day (see lib/scene/day.ts) where a project stands. */
export const chapterOf = (slug: string) => projects.findIndex((p) => p.slug === slug) + 2;

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

export function getNextProject(slug: string) {
  return projects[(projects.findIndex((p) => p.slug === slug) + 1) % projects.length];
}
