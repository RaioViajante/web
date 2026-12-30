package com.raioviajante.listen.platform.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;

/**
 * The sessions, and a memory of those that ended. An id never comes back, so one that was not found
 * is not looked for again: a cookie left in a lost computer would otherwise wake the database for as
 * long as its signature holds. Each instance remembers its own, and forgets them when it stops.
 */
class StoredSessions<S extends Session> implements SessionRepository<S> {

  private final SessionRepository<S> database;
  private final Runnable cleanUp;
  private final Cache<String, Boolean> ended = Caffeine.newBuilder().maximumSize(10_000).build();

  StoredSessions(SessionRepository<S> database, Runnable cleanUp) {
    this.database = database;
    this.cleanUp = cleanUp;
  }

  @Override
  public S createSession() {
    return database.createSession();
  }

  @Override
  public void save(S session) {
    database.save(session);
  }

  @Override
  public S findById(String id) {
    if (ended.getIfPresent(id) != null) {
      return null;
    }
    var session = database.findById(id);
    if (session == null) {
      ended.put(id, true);
    }
    return session;
  }

  @Override
  public void deleteById(String id) {
    database.deleteById(id);
    ended.put(id, true);
  }

  /**
   * Ends the browser's session, if it has one. The row goes first: invalidating removes the cookie
   * even when the database fails, and a sign-out that did not happen would look as if it had.
   */
  void end(HttpServletRequest request) {
    var session = request.getSession(false);
    if (session != null) {
      deleteById(session.getId());
      session.invalidate();
    }
  }

  void removeExpired() {
    cleanUp.run();
  }
}
