import { LegalPage } from "@raioviajante/design/templates";
import { CONTACT } from "../../../../../site/sites";

const contact = <a href={"mailto:" + CONTACT.email}>{CONTACT.email}</a>;

export function Privacy() {
  return (
    <LegalPage
      site="listen"
      title="Privacy policy"
      inShort={[
        { label: "use", value: "The owner only" },
        { label: "sign-in", value: "GitHub" },
        { label: "tracking", value: "None" },
        { label: "contact", value: contact },
      ]}
      sections={[
        {
          title: "Who can use listen",
          body: (
            <p>Anyone can open the public pages. Only the owner can sign in.</p>
          ),
        },
        {
          title: "Sign-in and cookies",
          body: (
            <>
              <p>
                When you authorize sign-in, GitHub shares your public profile
                with listen. Listen keeps the owner's account number, login and
                display name in the session. For another account, it keeps no
                profile and creates no session. Listen discards the GitHub
                access token after checking the account.
              </p>
              <p>
                Sign-in uses a temporary cookie. The owner receives a session
                cookie and a cookie that protects sign-out from requests made by
                another site. The session ends after 30 days without use or 90
                days from sign-in, whichever comes first. A visit that does not
                start sign-in sets no cookies.
              </p>
            </>
          ),
        },
        {
          title: "Application logs",
          body: (
            <p>
              Listen records sign-in events and slow or failed requests for
              operation and security. These application logs go to Google Cloud
              Logging. They omit IP addresses, browser headers, cookies, query
              strings, request bodies and the identity of a rejected account.
            </p>
          ),
        },
        {
          title: "Google Cloud trace sample",
          body: (
            <p>
              Google Cloud Run independently samples some requests for timing. A
              sample may include the full URL, including the temporary OAuth
              parameters on the GitHub callback. Google keeps these traces for
              30 days and makes them available to people with permission in the
              Google Cloud project.
            </p>
          ),
        },
        {
          title: "Tracking",
          body: (
            <p>
              Listen uses no analytics, advertising trackers or browser
              telemetry.
            </p>
          ),
        },
        {
          title: "Contact",
          body: <p>For questions about privacy, write to {contact}.</p>,
        },
      ]}
    />
  );
}
