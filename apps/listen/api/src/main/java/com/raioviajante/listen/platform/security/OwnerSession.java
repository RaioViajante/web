package com.raioviajante.listen.platform.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpRequestResponseHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;

/**
 * Keeps the owner in the session, as three strings, and finds them there again. Spring's own version
 * stores its Java objects, which an upgrade of the library may not be able to read.
 */
@Component
@ConditionalOnWebApplication
public class OwnerSession implements SecurityContextRepository {

  private static final Logger log = LoggerFactory.getLogger(OwnerSession.class);

  private static final String ID = "id";
  private static final String LOGIN = "login";
  private static final String DISPLAY_NAME = "name";

  private final String ownerId;
  private final Duration absolute;
  private final CsrfCookie csrf;

  OwnerSession(SignInProperties properties, CsrfCookie csrf) {
    this.ownerId = properties.ownerId();
    this.absolute = properties.absolute();
    this.csrf = csrf;
  }

  /** Signs out: the row goes, and with it the cookies. */
  public void end(HttpServletRequest request, HttpServletResponse response) {
    close(request);
    csrf.saveToken(null, request, response);
    SecurityContextHolder.clearContext();
    log.atInfo().addKeyValue("event", "auth_signed_out").log("the owner signed out");
  }

  /** Ends the browser's session, if it has one. */
  static void close(HttpServletRequest request) {
    var session = request.getSession(false);
    if (session != null) {
      session.invalidate();
    }
  }

  /** Called through loadDeferredContext, and so only when something asks who is calling. */
  @Override
  @SuppressWarnings("deprecation")
  public SecurityContext loadContext(HttpRequestResponseHolder holder) {
    var context = SecurityContextHolder.createEmptyContext();
    owner(holder.getRequest())
        .ifPresent(
            owner ->
                context.setAuthentication(
                    UsernamePasswordAuthenticationToken.authenticated(
                        owner, null, owner.getAuthorities())));
    return context;
  }

  @Override
  public boolean containsContext(HttpServletRequest request) {
    return owner(request).isPresent();
  }

  /** Called once, by the sign-in, after Spring Security has put a new session in place. */
  @Override
  public void saveContext(
      SecurityContext context, HttpServletRequest request, HttpServletResponse response) {
    var authentication = context.getAuthentication();
    if (authentication == null || !(authentication.getPrincipal() instanceof Owner owner)) {
      throw new IllegalStateException("only the owner has a session");
    }
    var session = request.getSession();
    session.setAttribute(ID, owner.id());
    session.setAttribute(LOGIN, owner.login());
    session.setAttribute(DISPLAY_NAME, owner.displayName());
  }

  private Optional<Owner> owner(HttpServletRequest request) {
    var session = request.getSession(false);
    if (session == null) {
      return Optional.empty();
    }
    // The owner is checked again each time, so that changing LISTEN_OWNER_ID ends every session.
    if (tooOld(session) || ownerId.isEmpty() || !ownerId.equals(session.getAttribute(ID))) {
      session.invalidate();
      return Optional.empty();
    }
    return Optional.of(
        new Owner(
            ownerId,
            (String) session.getAttribute(LOGIN),
            (String) session.getAttribute(DISPLAY_NAME)));
  }

  private boolean tooOld(HttpSession session) {
    var created = Instant.ofEpochMilli(session.getCreationTime());
    return !Instant.now().isBefore(created.plus(absolute));
  }
}
