// The Order Up! case page. The route in app/ only chooses the locale.

import { orderUpBrand, orderUpTour } from "@raioviajante/design/order-up";
import type { LocaleId } from "../../../../site/locales";
import { orderUpCopyFor } from "./copy";
import { BoardCase } from "./BoardCase";
import "./order-up-case.css";

export function OrderUpCase({ locale }: { locale: LocaleId }) {
  return (
    <BoardCase
      locale={locale}
      copy={orderUpCopyFor(locale)}
      tour={orderUpTour}
      brand={orderUpBrand}
      demo="/work/order-up/"
      brandClass="ou"
    />
  );
}
