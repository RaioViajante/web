import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@raioviajante/design/parts";
import { ListenNav } from "../components/ListenNav";
import { endSession, readAccount, type Account } from "./api";

type View =
  | { kind: "loading" | "visitor" | "unavailable" }
  | { kind: "owner"; account: Account };

export function Session({
  signInHref,
  checkSession,
  signInFailed,
}: {
  signInHref: string;
  checkSession: boolean;
  signInFailed: boolean;
}) {
  const [view, setView] = useState<View>({
    kind: checkSession ? "loading" : "visitor",
  });
  const [attempt, setAttempt] = useState(0);
  const [signInNotice, setSignInNotice] = useState(signInFailed);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const returnFocus = useRef(false);
  const signIn = useRef<HTMLAnchorElement>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!checkSession) return;
    const request = new AbortController();
    const timer = setTimeout(() => {
      request.abort();
      setView({ kind: "unavailable" });
    }, 15_000);

    void readAccount(request.signal)
      .then((account) => {
        if (!request.signal.aborted)
          setView(account ? { kind: "owner", account } : { kind: "visitor" });
      })
      .catch(() => {
        if (!request.signal.aborted) setView({ kind: "unavailable" });
      })
      .finally(() => clearTimeout(timer));

    return () => {
      request.abort();
      clearTimeout(timer);
    };
  }, [attempt, checkSession]);

  useEffect(() => {
    if (view.kind === "loading" || !returnFocus.current) return;
    returnFocus.current = false;
    if (view.kind === "visitor") signIn.current?.focus();
    else if (view.kind === "unavailable") retry.current?.focus();
    else main.current?.focus();
  }, [view.kind]);

  async function signOut() {
    setSigningOut(true);
    setSignOutFailed(false);
    try {
      await endSession(document.cookie);
      setSignInNotice(false);
      returnFocus.current = true;
      setView({ kind: "visitor" });
    } catch {
      setSignOutFailed(true);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      {view.kind !== "loading" && (
        <ListenNav signedIn={view.kind === "owner"} current="/" />
      )}
      <main
        ref={main}
        className="rv-main rv-column listen-main"
        id="content"
        tabIndex={-1}
      >
        <PageHeader title="listen" />
        <div role="status">
          {view.kind === "loading" && <p>Checking sign-in…</p>}
          {view.kind === "unavailable" && (
            <p>The server didn’t respond. Try again.</p>
          )}
          {view.kind === "visitor" && signInNotice && (
            <p>Sign-in didn’t finish. Try again.</p>
          )}
        </div>
        {view.kind === "unavailable" && (
          <button
            className="listen-action"
            ref={retry}
            onClick={() => {
              returnFocus.current = true;
              setView({ kind: "loading" });
              setAttempt(attempt + 1);
            }}
            type="button"
          >
            Try again
          </button>
        )}
        {view.kind === "visitor" && (
          <>
            <a
              className="listen-action listen-sign-in"
              ref={signIn}
              href={signInHref}
            >
              Continue with GitHub
            </a>
            <figure className="prose listen-excerpt">
              <blockquote
                lang="pt-BR"
                cite="https://www.eapoe.org/works/tales/ushera.htm"
              >
                {
                  "Durante todo um dia monótono, escuro e sem ruído, no outono daquele ano, quando as nuvens pendiam baixas e pesadas no céu, eu vinha atravessando sozinho, a cavalo, uma região singularmente erma. […] Não sei explicar, mas, ao primeiro olhar sobre o edifício, uma melancolia insuportável invadiu meu espírito."
                }
              </blockquote>
              <figcaption>
                Edgar Allan Poe, <cite>The Fall of the House of Usher</cite>
              </figcaption>
            </figure>
          </>
        )}
        {view.kind === "owner" && (
          <>
            <p className="listen-account">
              Signed in as @{view.account.login}{" "}
              <span aria-hidden="true">·</span>
              <button
                className="listen-action"
                type="button"
                disabled={signingOut}
                onClick={() => void signOut()}
              >
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </p>
            {signOutFailed && (
              <p role="alert">Sign-out didn’t finish. Try again.</p>
            )}
            <p>Reading arrives in the next update.</p>
          </>
        )}
      </main>
    </>
  );
}
