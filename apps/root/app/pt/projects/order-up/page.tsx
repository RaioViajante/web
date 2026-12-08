import { RootShell } from "../../../../components/RootShell";
import { OrderUpCase } from "../../../../components/projects/case-order-up";
import { metadataFor } from "../../../../lib/seo";
import { routes } from "../../../../lib/routes";

const path = routes["projects-order-up"]["pt-BR"]!;
export const metadata = metadataFor(path);

export default function OrderUpCasePagePt() {
  return (
    <RootShell current={path} locale="pt-BR">
      <OrderUpCase locale="pt-BR" />
    </RootShell>
  );
}
