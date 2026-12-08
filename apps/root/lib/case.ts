// The parts every case page shares: its tour and its demo layer. Each case's
// copy (stucco.ts, quadra.ts, order-up.ts) uses these shapes for those parts,
// and the cases told with brand boards (Quadra, Order Up!) share the whole
// page's shape. This file imports nothing, so a plain Node test can load it.

export type CaseDevice = "desktop" | "mobile";

export interface CaseStep {
  title: string;
  caption: string;
}

export interface CaseTourCopy<Group extends string = string> {
  heading: string;
  device: string;
  steps: string;
  desktop: string;
  mobile: string;
  previous: string;
  next: string;
  /** Alt text of a screenshot; takes {device} and {title}. */
  shotAlt: string;
  groups: Record<Group, string>;
  captions: Record<CaseDevice, Record<string, CaseStep>>;
}

export interface CaseDemoCopy {
  open: string;
  hint: string;
  label: string;
  newTab: string;
  close: string;
  loading: string;
}

/**
 * Every word of a case page told with brand boards (components/projects/
 * BoardCase.tsx): the head, the facts, the tour and seven numbered sections.
 */
export interface BoardCaseCopy<
  Group extends string = string,
  Board extends string = string,
> {
  kicker: string;
  title: string;
  intro: string;
  note: string;
  demo: CaseDemoCopy;
  facts: readonly { term: string; value: string; wide: boolean }[];
  tour: CaseTourCopy<Group>;
  brief: {
    heading: string;
    lead: string;
    items: readonly string[];
    note: string;
  };
  goals: { heading: string; items: readonly string[] };
  done: {
    heading: string;
    lead: string;
    groups: readonly { title: string; items: readonly string[] }[];
  };
  brand: {
    heading: string;
    lead: string;
    cover: string;
    coverAlt: string;
    boards: Record<Board, { title: string; spec: string }>;
  };
  tech: {
    heading: string;
    lead: string;
    rows: readonly { term: string; value: string }[];
  };
  reimagined: {
    heading: string;
    lead: string;
    original: { title: string; items: readonly string[] };
    concepts: { title: string; items: readonly string[] };
  };
  result: { heading: string; lead: string; items: readonly string[] };
  cta: string;
  backAll: string;
}
