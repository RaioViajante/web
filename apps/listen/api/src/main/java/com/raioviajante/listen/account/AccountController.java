package com.raioviajante.listen.account;

import com.raioviajante.listen.platform.security.Owner;
import com.raioviajante.listen.platform.security.OwnerSession;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Both are for the owner alone; the sign-in itself is platform.security.GitHubSignIn. */
@RestController
@ConditionalOnWebApplication
@ApiResponse(responseCode = "401", description = "Nobody is signed in", content = @Content)
class AccountController {

  record Me(
      @Schema(requiredMode = Schema.RequiredMode.REQUIRED) String login,
      @Schema(requiredMode = Schema.RequiredMode.REQUIRED) String name) {}

  private final OwnerSession session;

  AccountController(OwnerSession session) {
    this.session = session;
  }

  /** The page asks this first, so it is also where the page gets its CSRF cookie. */
  @GetMapping("/api/me")
  @ApiResponse(responseCode = "200", description = "The owner")
  Me me(
      @Parameter(hidden = true) @AuthenticationPrincipal Owner owner,
      @Parameter(hidden = true) CsrfToken csrf) {
    // Reading the token is what sends the cookie. A visitor never gets this far, nor a cookie.
    csrf.getToken();
    return new Me(owner.login(), owner.displayName());
  }

  @PostMapping("/api/auth/logout")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @ApiResponse(responseCode = "204", description = "Signed out")
  void signOut(HttpServletRequest request, HttpServletResponse response) {
    session.end(request, response);
  }
}
