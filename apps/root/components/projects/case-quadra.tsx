// The Quadra case page. The route in app/ only chooses the locale.

import { SiteLink } from "@raioviajante/design/components";
import { quadraBrand, quadraTour } from "@raioviajante/design/quadra";
import type { LocaleId } from "../../../../site/locales";
import { quadraCopyFor } from "./copy";
import { quadraPartner } from "../../lib/quadra";
import { BoardCase } from "./BoardCase";
import "./quadra-case.css";

export function QuadraCase({ locale }: { locale: LocaleId }) {
  const copy = quadraCopyFor(locale);
  return (
    <BoardCase
      locale={locale}
      copy={copy}
      tour={quadraTour}
      brand={quadraBrand}
      demo="/work/quadra/"
      brandClass="qd"
      credit={
        <p className="sc-credit">
          {copy.credit.with}{" "}
          <SiteLink href={quadraPartner.profile} newTab={locale}>
            {quadraPartner.name}
          </SiteLink>
          <span aria-hidden="true">·</span>
          <SiteLink href={quadraPartner.profile} newTab={locale}>
            {copy.credit.profile}
            <span className="rv-sr-only">: {quadraPartner.name}</span>
          </SiteLink>
        </p>
      }
    />
  );
}
