import { isLocaleId, type LocaleId } from "../../site/locales";

// The shared UI strings that browser code reads: sound, search, soft blocks and
// the "on this page" list. Every page downloads this file, in every locale, so
// a string belongs here only when a script needs it. The full catalog
// (`catalog.ts`) is server-only and takes these words from here, so each one is
// written once. Browser modules never import `catalog.ts`; a test bundles them
// and checks (tests/browser-catalog.test.ts).

/** The callout kinds of the soft blocks; `blocks/build.ts` derives its type from this list. */
export type CalloutKindId =
  "note" | "important" | "warning" | "deprecated" | "til" | "careful";

export interface BrowserCatalog {
  shell: {
    onThisPageAria: string;
  };
  sound: {
    on: string;
    off: string;
    /** Accessible name and action for the toggle. */
    aria: (enabled: boolean) => string;
  };
  lang: {
    /** Language names as written in this catalog's language, by locale. */
    names: Record<LocaleId, string>;
  };
  search: {
    found: (count: number, query: string) => string;
    nothing: string;
    /** The current host's index could not be read. */
    unavailable: string;
    /** Other hosts that could not be reached; the rest still search. */
    unreachable: (sites: string) => string;
    /** Other hosts that do not publish the locale yet. */
    notPublished: (sites: string, language: string) => string;
  };
  /**
   * Controls and labels of the soft blocks (docs/blocks.md): rendered into the
   * markup at build time for the page's locale, and repainted by the block
   * behavior from the catalog selected by `<html lang>` when a page was built
   * without a locale.
   */
  blocks: {
    copy: string;
    copyCommands: string;
    /** Feedback shown on the copy button for a moment after copying. */
    copied: string;
    /** Accessible name of the file tab list of a tabbed block. */
    files: string;
    /** Tab label for a panel without a file name. */
    fileNumber: (index: number) => string;
    /** Label of the control that expands a collapsed block. */
    showAll: (lines: number) => string;
    showLess: string;
    /** The highlighted lines of the meta row, a single line or a range. */
    line: (line: number) => string;
    lines: (from: number, to: number) => string;
    callouts: Record<CalloutKindId, string>;
    /** Accessible name of the footnote list. */
    footnotes: string;
    /** Accessible name of a footnote's link back to its reference (`1`, `1-2`). */
    footnoteBack: (reference: string) => string;
    /** Accessible names of keyboard-scrollable regions (wide code and tables). */
    scrollCode: string;
    scrollTable: string;
  };
}

export const browserCatalogs = {
  en: {
    shell: {
      onThisPageAria: "on this page",
    },
    sound: {
      on: "ON",
      off: "OFF",
      aria: (enabled) =>
        `Sound ${enabled ? "on" : "off"}. Click to ${enabled ? "mute" : "enable"}.`,
    },
    lang: {
      names: { en: "English", "pt-BR": "Portuguese" },
    },
    search: {
      found: (count, query) =>
        `found ${count} ${count === 1 ? "thing" : "things"} about “${query}”!`,
      nothing: "hmm… nothing yet.",
      unavailable: "search is unavailable right now.",
      unreachable: (sites) => `couldn't reach ${sites}: showing the rest.`,
      notPublished: (sites, language) =>
        `${sites}: no ${language} results yet.`,
    },
    blocks: {
      copy: "copy",
      copyCommands: "copy commands",
      copied: "copied",
      files: "Files",
      fileNumber: (index) => `file ${index}`,
      showAll: (lines) => `show all ${lines} lines`,
      showLess: "show less",
      line: (line) => `line ${line}`,
      lines: (from, to) => `lines ${from}–${to}`,
      callouts: {
        note: "Note",
        important: "Important",
        warning: "Warning",
        deprecated: "Deprecated",
        til: "TIL",
        careful: "Careful",
      },
      footnotes: "Footnotes",
      footnoteBack: (reference) => `Back to reference ${reference}`,
      scrollCode: "Code, scrolls sideways",
      scrollTable: "Table, scrolls sideways",
    },
  },
  "pt-BR": {
    shell: {
      onThisPageAria: "nesta página",
    },
    sound: {
      on: "LIGADO",
      off: "DESLIGADO",
      aria: (enabled) =>
        `Som ${enabled ? "ligado" : "desligado"}. Clique para ${enabled ? "silenciar" : "ativar"}.`,
    },
    lang: {
      names: { en: "inglês", "pt-BR": "português" },
    },
    search: {
      found: (count, query) =>
        `${count === 1 ? "encontrei 1 coisa" : `encontrei ${count} coisas`} sobre “${query}”!`,
      nothing: "hmm… nada por enquanto.",
      unavailable: "a busca está indisponível agora.",
      unreachable: (sites) =>
        `não consegui acessar ${sites}: mostrando o resto.`,
      notPublished: (sites, language) =>
        `${sites}: ainda sem resultados em ${language}.`,
    },
    blocks: {
      copy: "copiar",
      copyCommands: "copiar comandos",
      copied: "copiado",
      files: "Arquivos",
      fileNumber: (index) => `arquivo ${index}`,
      showAll: (lines) =>
        lines === 1 ? "mostrar a linha" : `mostrar as ${lines} linhas`,
      showLess: "mostrar menos",
      line: (line) => `linha ${line}`,
      lines: (from, to) => `linhas ${from}–${to}`,
      callouts: {
        note: "Nota",
        important: "Importante",
        warning: "Aviso",
        deprecated: "Obsoleto",
        til: "Aprendi hoje",
        careful: "Cuidado",
      },
      footnotes: "Notas de rodapé",
      footnoteBack: (reference) => `Voltar para a referência ${reference}`,
      scrollCode: "Código, rola para o lado",
      scrollTable: "Tabela, rola para o lado",
    },
  },
} as const satisfies Record<LocaleId, BrowserCatalog>;

/** The browser strings of a locale. A locale without them is a bug: it throws, it never falls back. */
export function browserCatalogFor(locale: LocaleId): BrowserCatalog {
  if (!isLocaleId(locale))
    throw new RangeError(`Unsupported locale ${JSON.stringify(locale)}`);
  return browserCatalogs[locale];
}
