// The CV page: every word on it, on screen and on the printed sheet. The text
// is the owner's approved copy: do not rewrite it. Portuguese is `ptCv` in
// pt.ts, typed by the same interface.
//
// Privacy: the only email is the public one, the location stays at "São Paulo,
// Brazil", and there is no phone number, company or university name.

import { identity } from "../../../seo/structured-data.ts";
import { CONTACT, GO, siteOrigins } from "../../../site/sites.ts";

export interface CvContact {
  name: string;
  /** What the row and the printed sheet show. */
  value: string;
  href: string;
}

export interface CvJob {
  title: string;
  context: string;
  period: string;
  highlights: readonly string[];
}

export interface CvRow {
  name: string;
  note: string;
}

export interface CvCopy {
  label: string;
  name: string;
  headline: string;
  location: string;
  /** The button that opens the print dialog. */
  print: string;
  contact: { heading: string; rows: readonly CvContact[] };
  summary: { heading: string; text: string };
  /** `order` is the note beside the heading, on the printed sheet only. */
  experience: { heading: string; order: string; jobs: readonly CvJob[] };
  skills: {
    heading: string;
    groups: readonly { name: string; items: readonly string[] }[];
  };
  education: { heading: string; rows: readonly CvRow[] };
  languages: { heading: string; rows: readonly CvRow[] };
  invite: { heading: string; action: string };
}

const bare = (href: string) => href.replace("https://", "");
const linkedin = `${GO.href}/linkedin`;

/** The same in both languages. */
export const cvContacts: readonly CvContact[] = [
  { name: "e-mail", value: CONTACT.email, href: `mailto:${CONTACT.email}` },
  { name: "linkedin", value: bare(linkedin), href: linkedin },
  { name: "github", value: bare(identity.github), href: identity.github },
  { name: "site", value: bare(siteOrigins.root), href: siteOrigins.root },
];

export const cvCopy: CvCopy = {
  label: "CV",
  name: "Bryan Alvarenga",
  headline: "Java Full-Stack Developer · Spring Boot and React",
  location: "São Paulo, Brazil",
  print: "Print or save as PDF",
  contact: { heading: "Contact", rows: cvContacts },
  summary: {
    heading: "Summary",
    text: "Full-stack developer working with Java, Spring Boot and React, with two years of freelance web development and current experience on enterprise systems for public administration. Looking for back-end roles with Java and Spring, or full-stack roles with Java and React.",
  },
  experience: {
    heading: "Experience",
    order: "newest first",
    jobs: [
      {
        title: "Java Full-Stack Developer",
        context: "public-sector software company",
        period: "Nov 2026 – present",
        highlights: [
          "REST APIs in Java and Spring Boot for public administration systems with dense business rules.",
          "Front ends in React with PrimeReact on new projects, and JSF with PrimeFaces on legacy systems.",
          "Persistence with JPA and Hibernate on PostgreSQL and Oracle; SQL written by hand.",
          "Legacy code: tracing defects, fixing them, and leaving the code easier to change.",
          "Unit and integration tests, API checks in Postman, Git, sprints and daily stand-ups.",
        ],
      },
      {
        title: "Freelance Web Developer",
        context: "own clients",
        period: "Jan 2025 – present",
        highlights: [
          "Websites and web systems for small businesses, from design to deploy.",
        ],
      },
      {
        title: "Programming Content Creator",
        context: "@RaioViajando",
        period: "Nov 2025 – present",
        highlights: [
          "Programming tutorials and demos, one video, one repository: code, script, recording and editing.",
        ],
      },
      {
        title: "Freelance Hardware Technician",
        context: "own clients",
        period: "Oct 2021 – Jan 2025",
        highlights: [
          "Diagnostics, repairs, component upgrades, system setup and support for individual clients.",
        ],
      },
    ],
  },
  skills: {
    heading: "Skills",
    groups: [
      {
        name: "Back end",
        items: [
          "Java",
          "Spring Boot",
          "Java EE",
          "JPA / Hibernate",
          "REST APIs",
          "Tomcat",
        ],
      },
      {
        name: "Front end",
        items: [
          "TypeScript",
          "React",
          "PrimeReact",
          "Angular",
          "Next.js",
          "Astro",
          "JSF / PrimeFaces",
        ],
      },
      { name: "Data", items: ["PostgreSQL", "Oracle", "MySQL"] },
      {
        name: "Tools",
        items: [
          "Git / GitHub",
          "Docker",
          "Kubernetes",
          "Postman",
          "Vercel",
          "Playwright",
          "Linux (Fedora, Arch)",
        ],
      },
    ],
  },
  education: {
    heading: "Education",
    rows: [
      { name: "B.Sc. in Software Engineering", note: "2025 – 2028 (expected)" },
    ],
  },
  languages: {
    heading: "Languages",
    rows: [
      { name: "Portuguese", note: "native" },
      { name: "English", note: "intermediate" },
    ],
  },
  invite: { heading: "Hiring?", action: "Get in touch" },
};
