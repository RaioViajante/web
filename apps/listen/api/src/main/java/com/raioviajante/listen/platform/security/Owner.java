package com.raioviajante.listen.platform.security;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.core.user.OAuth2User;

/**
 * The one person who uses listen, and all that is kept of their GitHub account.
 *
 * @param id the account's number
 * @param login the account's login when they signed in
 * @param displayName their name on GitHub, or the login if they have none there
 */
public record Owner(String id, String login, String displayName) implements OAuth2User {

  /** For Spring Security: what identifies the person. */
  @Override
  public String getName() {
    return id;
  }

  @Override
  public Map<String, Object> getAttributes() {
    return Map.of();
  }

  @Override
  public Collection<? extends GrantedAuthority> getAuthorities() {
    return List.of();
  }
}
