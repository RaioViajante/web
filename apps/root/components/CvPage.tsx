// The CV in either language. The routes in app/ only choose the locale. The
// page is built from the About page's parts; what prints is `CvSheet`, a
// separate A4 sheet with the same copy, hidden on screen (app/cv/cv.css).

import Link from "next/link";
import {
  LeaderRow,
  PageHeader,
  Section,
} from "@raioviajante/design/components";
import { DEFAULT_LOCALE, type LocaleId } from "../../../site/locales";
import { CONTACT } from "../../../site/sites";
import { cvCopy, type CvCopy } from "../lib/cv";
import { ptCv } from "../lib/pt";
import { routes } from "../lib/routes";
import { PrintButton } from "./PrintButton";
import "../app/about/about.css";
import "../app/cv/cv.css";

export function CvPage({ locale }: { locale: LocaleId }) {
  const copy = locale === DEFAULT_LOCALE ? cvCopy : ptCv;
  return (
    <>
      <div className="cv-screen">
        <PageHeader label={copy.label} title={copy.name} line={copy.headline} />
        <div className="cv-intro">
          <p>{copy.location}</p>
          <PrintButton label={copy.print} />
        </div>

        <Section number="01." title={copy.contact.heading} id="contact-heading">
          <div className="about-rows">
            {copy.contact.rows.map(({ name, value, href }) => (
              <LeaderRow
                key={name}
                label={name}
                value={value}
                href={href}
                newTab={locale}
              />
            ))}
          </div>
        </Section>

        <Section number="02." title={copy.summary.heading} id="summary-heading">
          <p className="about-p">{copy.summary.text}</p>
        </Section>

        <Section
          number="03."
          title={copy.experience.heading}
          id="experience-heading"
        >
          {copy.experience.jobs.map((job) => (
            <article key={job.title} className="cv-job">
              <div className="cv-job__head">
                <h3>{job.title}</h3>
                <span className="rv-leader__dots" aria-hidden="true" />
                <span className="cv-job__period">{job.period}</span>
              </div>
              <p className="cv-job__context">{job.context}</p>
              <ul>
                {job.highlights.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </article>
          ))}
        </Section>

        <Section number="04." title={copy.skills.heading} id="skills-heading">
          <dl className="about-tools">
            {copy.skills.groups.map(({ name, items }) => (
              <div key={name} className="about-tools__group">
                <dt>{name}</dt>
                <dd>
                  <ul className="about-chips">
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </Section>

        {(["education", "languages"] as const).map((key, index) => (
          <Section
            key={key}
            number={`0${index + 5}.`}
            title={copy[key].heading}
            id={`${key}-heading`}
          >
            <div className="about-rows">
              {copy[key].rows.map(({ name, note }) => (
                <LeaderRow key={name} label={name} value={note} />
              ))}
            </div>
          </Section>
        ))}

        <section className="about-invite" aria-labelledby="invite-heading">
          <div>
            <h2 id="invite-heading">{copy.invite.heading}</h2>
            <p>{CONTACT.email}</p>
          </div>
          <Link
            className="about-button"
            href={routes.contact[locale]!}
            prefetch={false}
            data-sound="nav"
          >
            <span>{copy.invite.action}</span>
            <span className="about-arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </section>
      </div>
      <CvSheet copy={copy} />
    </>
  );
}

/**
 * The printed CV: one A4 page, with the experience drawn as a commit graph.
 * Its headings are roles, not h1/h2, because the document already has the
 * page's own; only one of the two is ever displayed.
 */
function CvSheet({ copy }: { copy: CvCopy }) {
  const heading = (title: string, note?: string) => (
    <div className="cv-sheet__heading" role="heading" aria-level={2}>
      {title}
      {note ? <span className="cv-sheet__quiet">· {note}</span> : null}
    </div>
  );
  return (
    <div className="cv-sheet">
      <div className="cv-sheet__name" role="heading" aria-level={1}>
        {copy.name}
      </div>
      <div className="cv-sheet__headline">{copy.headline}</div>
      <div className="cv-sheet__contacts">
        <span className="cv-sheet__quiet">{copy.location}</span>
        {copy.contact.rows.map(({ name, value }) => (
          <span key={name}>{value}</span>
        ))}
      </div>

      {heading(copy.summary.heading)}
      <p className="cv-sheet__summary">{copy.summary.text}</p>

      {heading(copy.experience.heading, copy.experience.order)}
      <div>
        {copy.experience.jobs.map((job) => (
          <div key={job.title} className="cv-commit">
            <span className="cv-commit__mark" aria-hidden="true">
              *
            </span>
            <div>
              <div className="cv-commit__head">
                <span className="cv-commit__period">{job.period}</span>
                <span className="cv-commit__title">{job.title}</span>
                <span className="cv-sheet__quiet">({job.context})</span>
              </div>
              <ul>
                {job.highlights.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      {heading(copy.skills.heading)}
      {copy.skills.groups.map(({ name, items }) => (
        <div key={name} className="cv-sheet__skills">
          <span className="cv-sheet__quiet">{name}</span>
          <span>{items.join(" · ")}</span>
        </div>
      ))}

      <div className="cv-sheet__columns">
        <div>
          {heading(copy.education.heading)}
          {copy.education.rows.map(({ name, note }) => (
            <div key={name}>
              {name}
              <div className="cv-sheet__quiet">{note}</div>
            </div>
          ))}
        </div>
        <div>
          {heading(copy.languages.heading)}
          {copy.languages.rows.map(({ name, note }) => (
            <div key={name}>
              {name} <span className="cv-sheet__quiet">{note}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="cv-sheet__foot">
        <span>{copy.name}</span>
        <span>1 / 1</span>
      </div>
    </div>
  );
}
