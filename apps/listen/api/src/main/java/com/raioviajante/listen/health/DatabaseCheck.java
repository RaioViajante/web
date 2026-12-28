package com.raioviajante.listen.health;

import java.sql.SQLException;
import java.time.Duration;
import java.time.Instant;
import java.time.InstantSource;
import java.util.Optional;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Whether the database answers. Asking wakes it, and it is billed while awake, so an answer is kept
 * for a few seconds and simultaneous callers share one question.
 */
@Component
class DatabaseCheck {

  private record Answer(Instant at, SQLException failure) {}

  private static final Duration WAIT = Duration.ofSeconds(2);

  private final DataSource database;
  private final Duration keep;
  private final InstantSource clock;
  private final ReentrantLock lock = new ReentrantLock();
  private Answer last;

  @Autowired
  DatabaseCheck(DataSource database, @Value("${listen.health.keep}") Duration keep) {
    this(database, keep, InstantSource.system());
  }

  DatabaseCheck(DataSource database, Duration keep, InstantSource clock) {
    this.database = database;
    this.keep = keep;
    this.clock = clock;
  }

  /** Empty when the database answered. */
  Optional<SQLException> failure() {
    try {
      // Someone is already asking. Waiting long would hold a request slot for each caller.
      if (!lock.tryLock(WAIT.toMillis(), TimeUnit.MILLISECONDS)) {
        return Optional.of(new SQLException("the database is taking long to answer"));
      }
    } catch (InterruptedException interrupted) {
      Thread.currentThread().interrupt();
      return Optional.of(new SQLException("interrupted"));
    }
    try {
      if (last == null || !clock.instant().isBefore(last.at().plus(keep))) {
        var failure = ask();
        // The time after asking: a slow failure must not be stale when it arrives.
        last = new Answer(clock.instant(), failure);
      }
      return Optional.ofNullable(last.failure());
    } finally {
      lock.unlock();
    }
  }

  private SQLException ask() {
    try (var connection = database.getConnection()) {
      return connection.isValid(2) ? null : new SQLException("the connection is not valid");
    } catch (SQLException error) {
      return error;
    }
  }
}
