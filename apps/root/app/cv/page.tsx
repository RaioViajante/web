import { CvPage } from "../../components/CvPage";
import { RootShell } from "../../components/RootShell";
import { metadataFor } from "../../lib/seo";
import { routes } from "../../lib/routes";

const path = routes.cv.en!;
export const metadata = metadataFor(path);

export default function Cv() {
  return (
    <RootShell current={path}>
      <CvPage locale="en" />
    </RootShell>
  );
}
