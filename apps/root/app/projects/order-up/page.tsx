import { RootShell } from "../../../components/RootShell";
import { OrderUpCase } from "../../../components/projects/case-order-up";
import { metadataFor } from "../../../lib/seo";
import { routes } from "../../../lib/routes";

const path = routes["projects-order-up"].en!;
export const metadata = metadataFor(path);

export default function OrderUpCasePage() {
  return (
    <RootShell current={path}>
      <OrderUpCase locale="en" />
    </RootShell>
  );
}
