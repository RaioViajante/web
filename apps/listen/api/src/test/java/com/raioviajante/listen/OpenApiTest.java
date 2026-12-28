package com.raioviajante.listen;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.SerializationFeature;
import tools.jackson.databind.json.JsonMapper;

/**
 * openapi.json is what the web app's client is generated from, so it must match the code. After
 * changing an endpoint, write it again with {@code ./mvnw test -Dtest=OpenApiTest -Dopenapi.write}.
 */
@SpringBootTest(
    webEnvironment = WebEnvironment.RANDOM_PORT,
    properties = {"management.server.port=0", "springdoc.api-docs.enabled=true"})
class OpenApiTest {

  private static final Path FILE = Path.of("openapi.json");

  @LocalServerPort private int port;

  @Test
  void theCommittedSpecificationIsCurrent() throws Exception {
    var response = new Http(port).get("/api/openapi.json");
    assertThat(response.statusCode()).isEqualTo(200);
    var current =
        JsonMapper.builder()
                .enable(SerializationFeature.INDENT_OUTPUT)
                .build()
                .writeValueAsString(Http.json(response))
                .replace("\r\n", "\n")
            + "\n";

    if (System.getProperty("openapi.write") != null) {
      Files.writeString(FILE, current);
    }
    assertThat(Files.readString(FILE))
        .as("openapi.json is out of date: see this test's comment")
        .isEqualTo(current);
  }
}
