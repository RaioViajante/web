package com.raioviajante.listen.health;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.raioviajante.listen.platform.ListenProperties;
import com.raioviajante.listen.platform.errors.Problems;
import java.sql.SQLException;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** The controller alone; ApiTest covers what surrounds it. */
@WebMvcTest(HealthController.class)
@AutoConfigureMockMvc(addFilters = false)
@EnableConfigurationProperties(ListenProperties.class)
@Import(Problems.class)
class HealthControllerTest {

  @Autowired private MockMvc mvc;
  @MockitoBean private DatabaseCheck database;

  @Test
  void livenessDoesNotAskTheDatabase() throws Exception {
    mvc.perform(get("/api/health"))
        .andExpect(status().isOk())
        .andExpect(content().json("{\"status\":\"ok\"}"));
    verifyNoInteractions(database);
  }

  @Test
  void readinessFollowsTheDatabase() throws Exception {
    when(database.failure()).thenReturn(Optional.empty());
    mvc.perform(get("/api/health/ready")).andExpect(status().isOk());

    when(database.failure()).thenReturn(Optional.of(new SQLException("down")));
    mvc.perform(get("/api/health/ready")).andExpect(status().isServiceUnavailable());
  }
}
