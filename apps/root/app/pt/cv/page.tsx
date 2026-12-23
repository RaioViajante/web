import { CvPage } from "../../../components/CvPage";
import { RootShell } from "../../../components/RootShell";
import { metadataFor } from "../../../lib/seo";
import { routes } from "../../../lib/routes";

const path = routes.cv["pt-BR"]!;
export const metadata = metadataFor(path);

export default function CvPt() {
  return (
    <RootShell current={path} locale="pt-BR">
      <CvPage locale="pt-BR" />
    </RootShell>
  );
}
