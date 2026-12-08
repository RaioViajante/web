import { DEFAULT_LOCALE, type LocaleId } from "../../../../site/locales";
import { orderUpCopy, type OrderUpCopy } from "../../lib/order-up";
import {
  ptOrderUpCopy,
  ptProjectsCopy,
  ptQuadraCopy,
  ptStuccoCopy,
} from "../../lib/pt";
import { projectsCopy, type ProjectsCopy } from "../../lib/projects";
import { quadraCopy, type QuadraCopy } from "../../lib/quadra";
import { stuccoCopy, type StuccoCopy } from "../../lib/stucco";

/** The projects copy of a locale: English from lib/projects.ts, Portuguese from lib/pt.ts. */
export function projectsCopyFor(locale: LocaleId): ProjectsCopy {
  return locale === DEFAULT_LOCALE ? projectsCopy : ptProjectsCopy;
}

/** The Stucco. case page's copy in a locale. */
export function stuccoCopyFor(locale: LocaleId): StuccoCopy {
  return locale === DEFAULT_LOCALE ? stuccoCopy : ptStuccoCopy;
}

/** The Quadra case page's copy in a locale. */
export function quadraCopyFor(locale: LocaleId): QuadraCopy {
  return locale === DEFAULT_LOCALE ? quadraCopy : ptQuadraCopy;
}

/** The Order Up! case page's copy in a locale. */
export function orderUpCopyFor(locale: LocaleId): OrderUpCopy {
  return locale === DEFAULT_LOCALE ? orderUpCopy : ptOrderUpCopy;
}
