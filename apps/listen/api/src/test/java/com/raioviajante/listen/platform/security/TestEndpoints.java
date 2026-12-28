package com.raioviajante.listen.platform.security;

import com.raioviajante.fixtures.FailingController;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;

/** Adds the test controller and opens it. No annotation, so only tests that name it get it. */
public class TestEndpoints {

  @Bean
  FailingController failingController() {
    return new FailingController();
  }

  @Bean
  @Primary
  OpenEndpoints openEndpoints(@Value("${listen.probe-key}") String probeKey) {
    return new OpenEndpoints(
        List.of(
            new OpenEndpoints(false, probeKey).matcher(),
            PathPatternRequestMatcher.withDefaults().matcher("/test/**")));
  }
}
