import { createRoot } from "react-dom/client";
import { Session } from "./Session";

const root = document.getElementById("listen-session");

if (root) {
  const production = root.dataset.productionOrigin;
  const here = window.location;
  const local = here.hostname === "localhost" || here.hostname === "127.0.0.1";
  const checkSession = local || here.origin === production;
  const signInHref = (checkSession ? "" : production) + "/api/auth/github";
  const signInFailed = here.hash === "#sign-in-failed";
  if (signInFailed)
    history.replaceState(history.state, "", here.pathname + here.search);
  createRoot(root).render(
    <Session
      checkSession={checkSession}
      signInHref={signInHref}
      signInFailed={signInFailed}
    />,
  );
}
