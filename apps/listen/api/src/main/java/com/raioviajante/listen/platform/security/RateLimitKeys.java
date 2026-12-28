package com.raioviajante.listen.platform.security;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Optional;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * Whose allowance a request spends.
 *
 * <ul>
 *   <li>Signed in: the person, whatever the address. Traffic through Vercel shares a few addresses,
 *       and a new session must not bring a new allowance.
 *   <li>Not signed in, on an open endpoint: the address.
 *   <li>Not signed in, anywhere else: nobody's. The request is refused before it does any work.
 * </ul>
 */
@Component
class RateLimitKeys {

  private final OpenEndpoints open;
  private final ClientAddress addresses;

  RateLimitKeys(OpenEndpoints open, ClientAddress addresses) {
    this.open = open;
    this.addresses = addresses;
  }

  Optional<String> resolve(HttpServletRequest request, Authentication authentication) {
    if (authentication != null
        && authentication.isAuthenticated()
        && !(authentication instanceof AnonymousAuthenticationToken)) {
      return Optional.of("user:" + authentication.getName());
    }
    return open.matcher().matches(request)
        ? Optional.of("ip:" + addresses.of(request))
        : Optional.empty();
  }
}
