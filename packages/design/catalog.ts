import { isLocaleId, type LocaleId } from "../../site/locales";
import type { SiteId } from "../../site/sites";
import { browserCatalogs, type BrowserCatalog } from "./catalog-browser";

// The shared UI strings of the four sites, one complete catalog per registry
// locale (docs/i18n.md, "Shared UI catalogs"). `Record<LocaleId, SharedCatalog>`
// makes a missing locale or key a type error, and there is no fallback: a
// locale without its catalog throws instead of rendering English. Keys are
// English identifiers; values are public copy. Only presentation strings that
// `packages/design` itself renders live here. Page prose, taglines, project and
// experiment text, legal bodies and app-specific voice stay in the apps.
//
// Server-only: the strings that browser code also reads live in
// `catalog-browser.ts` and are spread in here, so none is written twice.

export interface SharedCatalog {
  shell: BrowserCatalog["shell"] & {
    skip: string;
    pages: string;
    pagesAria: string;
    onThisPage: string;
    experiments: string;
    experimentsAria: string;
  };
  footer: {
    sitesAria: string;
    legalAria: string;
    terms: string;
    privacy: string;
    /** The link to Root's page about the four sites, shown on the others. */
    aboutSites: string;
    /** Qualifier for a link whose destination is in another language. */
    inLanguage: (language: string) => string;
  };
  links: {
    /** Read after a link that opens in a new tab; not shown. */
    newTab: string;
  };
  sound: BrowserCatalog["sound"] & {
    label: string;
  };
  clock: {
    /** Accessible description before the quiet, non-live time value. */
    aria: (location: string) => string;
  };
  lang: BrowserCatalog["lang"] & {
    /** Accessible name of the control while it is only a status. */
    statusAria: (current: string) => string;
    /** Accessible name of the navigation holding the choice. */
    navAria: (current: string) => string;
    /** Accessible name when the compact control links to a counterpart. */
    switchAria: (current: string, target: string) => string;
    /** Accessible name when the compact control opens availability details. */
    availabilityAria: (current: string, target: string) => string;
    unavailable: (target: string) => string;
    home: (target: string) => string;
  };
  search: BrowserCatalog["search"] & {
    navLabel: string;
    eyebrow: string;
    heading: string;
    inputLabel: string;
    placeholder: string;
    scopeAria: string;
    thisSite: string;
    everywhere: string;
    prompts: Record<SiteId, string>;
    characterAlt: string;
    emptyArtAlt: string;
    empty: string;
    tryPrefix: string;
    or: string;
    /** The current host does not publish this locale yet (not an error). */
    skipped: (language: string) => string;
  };
  /** Chrome of the shared legal template; the legal text itself stays in the apps. */
  legal: {
    label: string;
    line: (host: string) => string;
    updated: (date: string) => string;
    applies: string;
    inShort: string;
  };
  pager: {
    aria: string;
    previous: string;
    next: string;
  };
  blocks: BrowserCatalog["blocks"];
  notFound: {
    label: string;
    title: string;
    art: string;
    requested: string;
    requestedState: string;
    tryInstead: string;
    ask: string;
  };
}

export const catalogs = {
  en: {
    shell: {
      ...browserCatalogs.en.shell,
      skip: "Skip to content",
      pages: "PAGES",
      pagesAria: "pages",
      onThisPage: "ON THIS PAGE",
      experiments: "EXPERIMENTS",
      experimentsAria: "experiments",
    },
    footer: {
      sitesAria: "RaioViajante sites",
      legalAria: "Legal",
      terms: "Terms of Use",
      privacy: "Privacy Policy",
      aboutSites: "About these sites",
      inLanguage: (language) => `in ${language}`,
    },
    links: { newTab: "opens in a new tab" },
    sound: {
      ...browserCatalogs.en.sound,
      label: "SOUND",
    },
    clock: {
      aria: (location) => `Owner's local time in ${location}`,
    },
    lang: {
      ...browserCatalogs.en.lang,
      statusAria: (current) => `Language: ${current}`,
      navAria: (current) => `Language. Current: ${current}`,
      switchAria: (current, target) =>
        `Language: ${current}. Switch to ${target}.`,
      availabilityAria: (current, target) =>
        `Language: ${current}. Check ${target} availability.`,
      unavailable: (target) => `This page is not available in ${target}.`,
      home: (target) => `Go to ${target} home →`,
    },
    search: {
      ...browserCatalogs.en.search,
      navLabel: "search",
      eyebrow: "ASK RAIOVIAJANTE",
      heading: "search",
      inputLabel: "SEARCH",
      placeholder: "type to search",
      scopeAria: "Search scope",
      thisSite: "this site",
      everywhere: "everywhere",
      prompts: {
        root: "what are you looking for?",
        dump: "what are you curious about?",
        docs: "what do you need to look up?",
        lab: "what do you want to poke at?",
      },
      characterAlt: "RaioViajante wondering, with a hand on his chin",
      emptyArtAlt: "RaioViajante and a cat looking through a pile of notes",
      empty: "maybe I haven't built it yet.",
      tryPrefix: "try",
      or: "or",
      skipped: (language) => `there are no ${language} results yet.`,
    },
    legal: {
      label: "LEGAL",
      line: (host) => `${host} · the short version first`,
      updated: (date) => `last updated ${date}`,
      applies: "applies to this site",
      inShort: "In short",
    },
    pager: {
      aria: "Previous and next",
      previous: "← Previous",
      next: "Next →",
    },
    blocks: browserCatalogs.en.blocks,
    notFound: {
      label: "404 · NOT FOUND",
      title: "I looked everywhere.",
      art: "RaioViajante shrugging, surrounded by question marks, under a sign that reads 404 page not found",
      requested: "requested",
      requestedState: "not found",
      tryInstead: "Try instead",
      ask: "Or just ask",
    },
  },
  "pt-BR": {
    shell: {
      ...browserCatalogs["pt-BR"].shell,
      skip: "Pular para o conteúdo",
      pages: "PÁGINAS",
      pagesAria: "páginas",
      onThisPage: "NESTA PÁGINA",
      experiments: "EXPERIMENTOS",
      experimentsAria: "experimentos",
    },
    footer: {
      sitesAria: "Sites do RaioViajante",
      legalAria: "Informações legais",
      terms: "Termos de Uso",
      privacy: "Política de Privacidade",
      aboutSites: "Sobre estes sites",
      inLanguage: (language) => `em ${language}`,
    },
    links: { newTab: "abre em nova aba" },
    sound: {
      ...browserCatalogs["pt-BR"].sound,
      label: "SOM",
    },
    clock: {
      aria: (location) => `Hora local do proprietário em ${location}`,
    },
    lang: {
      ...browserCatalogs["pt-BR"].lang,
      statusAria: (current) => `Idioma: ${current}`,
      navAria: (current) => `Idioma. Atual: ${current}`,
      switchAria: (current, target) =>
        `Idioma: ${current}. Mudar para ${target}.`,
      availabilityAria: (current, target) =>
        `Idioma: ${current}. Verificar disponibilidade em ${target}.`,
      unavailable: (target) => `Esta página não está disponível em ${target}.`,
      home: (target) => `Ir para a página inicial em ${target} →`,
    },
    search: {
      ...browserCatalogs["pt-BR"].search,
      navLabel: "busca",
      eyebrow: "PERGUNTE AO RAIOVIAJANTE",
      heading: "busca",
      inputLabel: "BUSCAR",
      placeholder: "digite para buscar",
      scopeAria: "Escopo da busca",
      thisSite: "este site",
      everywhere: "todos os sites",
      prompts: {
        root: "o que você está procurando?",
        dump: "sobre o que você está curioso?",
        docs: "o que você precisa consultar?",
        lab: "no que você quer mexer?",
      },
      characterAlt: "RaioViajante pensativo, com a mão no queixo",
      emptyArtAlt:
        "RaioViajante e um gato procurando em uma pilha de anotações",
      empty: "talvez eu ainda não tenha construído isso.",
      tryPrefix: "tente",
      or: "ou",
      skipped: (language) => `ainda não há resultados em ${language}.`,
    },
    legal: {
      label: "JURÍDICO",
      line: (host) => `${host} · a versão curta primeiro`,
      updated: (date) => `última atualização ${date}`,
      applies: "vale para este site",
      inShort: "Em resumo",
    },
    pager: {
      aria: "Anterior e próximo",
      previous: "← Anterior",
      next: "Próximo →",
    },
    blocks: browserCatalogs["pt-BR"].blocks,
    notFound: {
      label: "404 · NÃO ENCONTRADO",
      title: "Procurei em todo lugar.",
      art: "RaioViajante dando de ombros, cercado de pontos de interrogação, sob uma placa que diz 404 página não encontrada",
      requested: "solicitado",
      requestedState: "não encontrado",
      tryInstead: "Tente isto",
      ask: "Ou pergunte",
    },
  },
} as const satisfies Record<LocaleId, SharedCatalog>;

/** The catalog of a locale. A locale without one is a bug: it throws, it never falls back. */
export function catalogFor(locale: LocaleId): SharedCatalog {
  if (!isLocaleId(locale))
    throw new RangeError(`Unsupported locale ${JSON.stringify(locale)}`);
  const catalog: SharedCatalog | undefined = catalogs[locale];
  if (!catalog) throw new RangeError(`No shared catalog for ${locale}`);
  return catalog;
}
