package com.raioviajante.listen.platform.security;

import com.raioviajante.fixtures.FailingController;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;

/** Adds the test controller and opens it. No annotation, so only tests that name it get it. */
public class TestEndpoints {

  @Bean
  FailingController failingController() {
    return new FailingController();
  }

  @Bean
  @Primary
  Endpoints endpointsAndTests(
      @Value("${listen.probe-key}") String probeKey, SignInProperties signIn) {
    var real = new Endpoints(false, probeKey, signIn);
    return new Endpoints(
        new OrRequestMatcher(
            real.open(), PathPatternRequestMatcher.withDefaults().matcher("/test/**")),
        real.signedIn());
  }
}
