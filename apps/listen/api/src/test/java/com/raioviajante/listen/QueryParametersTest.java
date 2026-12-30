package com.raioviajante.listen;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Google keeps a sample of the addresses requested, and nobody can turn that off, so an address
 * carries no data (docs/decisions/0005-java-observability.md). What an endpoint needs to be told
 * goes in the body.
 *
 * <p>OpenApiTest keeps openapi.json equal to the code. An endpoint hidden from it, or one that reads
 * the query by itself, is not seen here: GitHub's answer to the sign-in is the only one, and the
 * decision says why.
 */
class QueryParametersTest {

  /**
   * Query parameters that are safe for anyone at Google Cloud to read, as {@code "GET /api/x?page"},
   * each with a comment that says why. Never one that holds text, a name, a search or a secret.
   */
  private static final Set<String> ALLOWED = Set.of();

  @Test
  void noAddressCarriesData() throws Exception {
    var specification = JsonMapper.shared().readTree(Files.readString(Path.of("openapi.json")));

    assertThat(specification.path("paths").isEmpty()).isFalse();
    assertThat(queryParameters(specification))
        .as("query parameters end up in Google's trace sample: see this test's comment")
        .containsExactlyInAnyOrderElementsOf(ALLOWED);
  }

  @Test
  void aParameterIsFoundWhereverItIsDeclared() {
    var specification =
        JsonMapper.shared()
            .readTree(
                """
                {
                  "paths": {
                    "/a": {"get": {"parameters": [{"name": "own", "in": "query"}]}},
                    "/b": {"parameters": [{"name": "shared", "in": "query"}], "post": {}},
                    "/c/{id}": {
                      "get": {
                        "parameters": [
                          {"$ref": "#/components/parameters/Named"},
                          {"name": "id", "in": "path"}
                        ]
                      }
                    }
                  },
                  "components": {"parameters": {"Named": {"name": "named", "in": "query"}}}
                }
                """);

    assertThat(queryParameters(specification))
        .containsExactly("GET /a?own", "GET /c/{id}?named", "POST /b?shared");
  }

  private static Set<String> queryParameters(JsonNode specification) {
    var found = new TreeSet<String>();
    for (var path : specification.path("paths").properties()) {
      for (var operation : path.getValue().properties()) {
        if (!operation.getValue().isObject()) {
          continue;
        }
        // A path's own parameters belong to each of its operations.
        for (var declared :
            List.of(path.getValue().path("parameters"), operation.getValue().path("parameters"))) {
          for (var parameter : declared) {
            var reference = parameter.path("$ref").asString("");
            var resolved =
                reference.isEmpty() ? parameter : specification.at(reference.substring(1));
            // "querystring", from OpenAPI 3.2, is the whole query as one parameter.
            if (resolved.path("in").asString("").startsWith("query")) {
              found.add(
                  "%s %s?%s"
                      .formatted(
                          operation.getKey().toUpperCase(),
                          path.getKey(),
                          resolved.path("name").asString("")));
            }
          }
        }
      }
    }
    return found;
  }
}
