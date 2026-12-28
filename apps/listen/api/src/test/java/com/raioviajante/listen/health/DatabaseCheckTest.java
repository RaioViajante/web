package com.raioviajante.listen.health;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.sql.Connection;
import java.sql.SQLException;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicReference;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;

class DatabaseCheckTest {

  private final DataSource database = mock();
  private final AtomicReference<Instant> now = new AtomicReference<>(Instant.EPOCH);
  private final DatabaseCheck check =
      new DatabaseCheck(database, Duration.ofSeconds(5), now::get);

  @Test
  void keepsTheAnswerForAWhile() throws SQLException {
    var connection = mock(Connection.class);
    when(connection.isValid(2)).thenReturn(true);
    when(database.getConnection()).thenThrow(new SQLException("down")).thenReturn(connection);

    assertThat(check.failure()).isPresent();
    now.set(Instant.EPOCH.plusMillis(4_999));
    assertThat(check.failure()).isPresent();
    verify(database, times(1)).getConnection();

    now.set(Instant.EPOCH.plusSeconds(5));
    assertThat(check.failure()).isEmpty();
    verify(connection).close();
  }

  @Test
  void aSlowFailureIsSharedToo() throws SQLException {
    when(database.getConnection())
        .thenAnswer(
            question -> {
              now.set(now.get().plusSeconds(8));
              throw new SQLException("timeout");
            });

    assertThat(check.failure()).isPresent();
    assertThat(check.failure()).isPresent();
    verify(database, times(1)).getConnection();
  }

  @Test
  void nobodyQueuesBehindASlowQuestion() throws Exception {
    var asked = new CountDownLatch(1);
    var answer = new CountDownLatch(1);
    when(database.getConnection())
        .thenAnswer(
            question -> {
              asked.countDown();
              answer.await();
              throw new SQLException("timeout");
            });

    var first = Thread.ofVirtual().start(check::failure);
    asked.await();
    assertThat(check.failure().orElseThrow().getMessage()).contains("taking long");
    answer.countDown();
    first.join();
    verify(database, times(1)).getConnection();
  }
}
