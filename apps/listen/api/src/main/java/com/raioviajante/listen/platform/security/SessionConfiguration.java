package com.raioviajante.listen.platform.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.nio.charset.StandardCharsets;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.support.GenericConversionService;
import org.springframework.jdbc.core.JdbcOperations;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.session.config.annotation.web.http.EnableSpringHttpSession;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.servlet.DispatcherServlet;
import org.springframework.web.servlet.FlashMap;
import org.springframework.web.servlet.FlashMapManager;

/**
 * Sessions in the database, in the tables of V2__sessions.sql. The library's own configuration asks
 * the database for its name at startup and cleans the tables every minute, and either would keep the
 * database awake and billed. Here the sign-in cleans them (GitHubSignIn).
 */
@Configuration(proxyBeanMethods = false)
@ConditionalOnWebApplication
@EnableSpringHttpSession
class SessionConfiguration {

  @Bean
  StoredSessions<?> sessions(
      JdbcOperations jdbc, PlatformTransactionManager transactions, SignInProperties properties) {
    var own = new TransactionTemplate(transactions);
    own.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    // Not a bean itself: as one, it would start the job that cleans.
    var database = new JdbcIndexedSessionRepository(jdbc, own);
    database.setDefaultMaxInactiveInterval(properties.idle());
    database.setCleanupCron(Scheduled.CRON_DISABLED);
    database.setConversionService(onlyStrings());
    return new StoredSessions<>(database, database::cleanUpExpiredSessions);
  }

  /**
   * Spring MVC looks in the session on every request, health included, for messages a redirect left
   * there. We leave none, so it finds none without looking. The name is what replaces its own.
   */
  @Bean(DispatcherServlet.FLASH_MAP_MANAGER_BEAN_NAME)
  FlashMapManager noFlashMaps() {
    return new FlashMapManager() {
      @Override
      public FlashMap retrieveAndUpdate(HttpServletRequest request, HttpServletResponse response) {
        return null;
      }

      @Override
      public void saveOutputFlashMap(
          FlashMap flashMap, HttpServletRequest request, HttpServletResponse response) {
        throw new UnsupportedOperationException("the session holds only who the owner is");
      }
    };
  }

  /** The default reads any Java object back from the table; OwnerSession keeps only strings. */
  private static GenericConversionService onlyStrings() {
    var conversion = new GenericConversionService();
    conversion.addConverter(
        Object.class, byte[].class, value -> ((String) value).getBytes(StandardCharsets.UTF_8));
    conversion.addConverter(
        byte[].class, Object.class, bytes -> new String(bytes, StandardCharsets.UTF_8));
    return conversion;
  }
}
