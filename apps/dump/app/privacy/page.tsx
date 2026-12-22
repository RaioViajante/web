import { staticMetadata } from "@/lib/seo";
import { LegalPage } from "@raioviajante/design/templates";

import { DumpShell } from "@/components/DumpShell";

export const metadata = staticMetadata("/privacy");

export default function Privacy() {
  return (
    <DumpShell current="/privacy">
      <LegalPage
        site="dump"
        title="Privacy Policy"
        inShort={[
          { label: "accounts", value: "none" },
          { label: "sound preference", value: "saved in a cookie" },
          { label: "comments", value: "GitHub, via giscus" },
        ]}
        sections={[
          {
            title: "In your browser",
            body: (
              <>
                <p>
                  Your sound preference is saved in a small cookie on
                  .raioviajante.com, so the raioviajante sites with sound share
                  it. The cookie is created only when you switch sound on or
                  off, holds just that choice, and lasts one year. It is not
                  used for tracking.
                </p>
                <p>
                  Older versions of the site kept the same sound choice in your
                  browser&apos;s local storage. The site only reads that old
                  value until you next switch sound, which removes it.
                </p>
                <p>
                  If you sign in with GitHub to comment, the giscus script that
                  runs on this page keeps a sign-in value in your browser&apos;s
                  local storage for dump.raioviajante.com, under the name
                  giscus-session. dump does not read or use it; giscus and
                  GitHub decide how long it stays valid. It is not created
                  unless you sign in.
                </p>
              </>
            ),
          },
          {
            title: "On the way to the page",
            body: (
              <p>
                Like any website, the host (Vercel) receives standard request
                data — IP address, browser and the page asked for — to deliver
                it.
              </p>
            ),
          },
          {
            title: "Comments and feeds",
            body: (
              <p>
                Comments go through giscus to GitHub Discussions. They load when
                the comments section comes near the screen as you scroll (on a
                short article, that can be as soon as the page opens), when you
                come back to an article after signing in with GitHub, or when
                you press Load comments in a browser that cannot detect
                scrolling. Before then this page does not contact giscus or
                GitHub. Once they load, your browser connects to giscus.app and
                GitHub. Signing in and posting happen with GitHub, under
                GitHub&apos;s privacy policy; dump never sees your password. The
                RSS feed is a plain file — feed readers request it like any
                page.
              </p>
            ),
          },
          {
            title: "Search",
            body: (
              <p>
                Search runs in your browser. The “everywhere” scope also reads
                the search indexes of the other RaioViajante sites; what you
                type is not sent to those sites.
              </p>
            ),
          },
        ]}
      />
    </DumpShell>
  );
}
