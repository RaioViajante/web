import { notFoundSeo, pageMetadata, type PageSeo } from "../../../seo/metadata";
import { DEFAULT_LOCALE, LOCALES, type LocaleId } from "../../../site/locales";
import { siteOrigins } from "../../../site/sites";
import { ptNotFound, ptPageSeo } from "./pt";
import { counterpartsOf, declaredPages, routes, type RouteKey } from "./routes";
export const origin = siteOrigins.root;

/** The English title and description of every Root page. */
const english: Record<RouteKey, { title: string; description: string }> = {
  home: {
    title: "raioviajante",
    description:
      "Personal home of RaioViajante: projects, technical writing, artwork and things built out of curiosity.",
  },
  about: {
    title: "about",
    description:
      "About RaioViajante, curiosity, computing and building things independently.",
  },
  cv: {
    title: "cv",
    description:
      "CV of Bryan Alvarenga, Java Full-Stack Developer · Spring Boot and React.",
  },
  projects: {
    title: "projects",
    description:
      "What RaioViajante builds: Mochifile, Ordelis, Refrain, Orbit and four more projects, and the cases told about client work, academic projects and my own product.",
  },
  "projects-all": {
    title: "all projects",
    description:
      "Every RaioViajante project, from file tools and music to a programming language and a game, filtered by kind.",
  },
  "projects-stucco": {
    title: "Stucco. · client work",
    description:
      "Case study of a website and brand identity for a plaster and drywall studio, shown as a concept demo with a fictional brand.",
  },
  "projects-quadra": {
    title: "Quadra · academic project",
    description:
      "Case study of an events and space-booking system for a university, made by two people as an academic project and reimagined as a fictional product with a front-end demo.",
  },
  "projects-order-up": {
    title: "Order Up! · own product",
    description:
      "Case study of a restaurant ordering product I designed and built, in operation since 2025, redesigned as the fictional Order Up!: online ordering, a kitchen display and a storefront under the restaurant's name, with a front-end demo.",
  },
  contact: {
    title: "contact",
    description:
      "Get in touch with RaioViajante by email and find public profiles.",
  },
  gallery: {
    title: "gallery",
    description:
      "A personal collection of character artwork, illustrations and visual experiments.",
  },
  "this-site": {
    title: "this site",
    description:
      "How raioviajante.com is built, designed and connected to dump, docs and lab.",
  },
  setup: {
    title: "setup",
    description:
      "The computers, tools and software in RaioViajante\u2019s working setup.",
  },
  terms: {
    title: "terms of use",
    description:
      "Terms of Use for raioviajante.com: scope, content, code and external destinations.",
  },
  privacy: {
    title: "privacy policy",
    description:
      "Privacy Policy for raioviajante.com: preferences, data, contact and your rights.",
  },
  search: {
    title: "Search",
    description:
      "Search RaioViajante\u2019s pages, projects and the wider ecosystem.",
  },
};

const content = (key: RouteKey, locale: LocaleId) =>
  locale === DEFAULT_LOCALE ? english[key] : ptPageSeo[key];

/** Every declared page, in every locale it exists, with its real counterparts. */
export const allPages: PageSeo[] = declaredPages().map(
  ({ key, locale, path, counterparts }) => {
    const copy = content(key, locale);
    if (!copy)
      throw new Error(`Route "${key}" is declared in ${locale} without copy`);
    return { path, ...copy, locale, counterparts };
  },
);

/** The English pages (with the Portuguese counterparts that exist). */
export const pages: PageSeo[] = allPages.filter(
  (page) => page.locale === DEFAULT_LOCALE,
);

/** Social-card records for the localized 404 documents Root publishes. */
export const notFoundPages: PageSeo[] = [
  { ...notFoundSeo, locale: DEFAULT_LOCALE },
  {
    ...notFoundSeo,
    ...ptNotFound.metadata,
    path: `${LOCALES["pt-BR"].urlPrefix}${notFoundSeo.path}`,
    locale: "pt-BR",
  },
];

export function metadataFor(path: string) {
  const page = allPages.find((page) => page.path === path);
  if (!page) throw new Error(`Unknown page: ${path}`);
  return pageMetadata(origin, "raioviajante", page);
}

export { counterpartsOf, routes };
