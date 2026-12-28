package com.raioviajante.listen;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Requests over a real connection, so that Tomcat and every filter take part. */
public record Http(int port) {

  private static final HttpClient CLIENT = HttpClient.newHttpClient();
  private static final JsonMapper JSON = new JsonMapper();

  public HttpResponse<String> get(String path, String... headers) throws Exception {
    return send(request(path, headers).GET());
  }

  /** Sends JSON with the CSRF token a page would read from its cookie. */
  public HttpResponse<String> post(String path, String json, String... headers) throws Exception {
    var token = "0b8f8f0e-5c1c-4a53-9a51-3a6a3c1d2e4f";
    return send(
        request(path, headers)
            .header("Content-Type", "application/json")
            .header("Cookie", "__Host-listen-csrf=" + token)
            .header("X-CSRF-Token", token)
            .POST(BodyPublishers.ofString(json)));
  }

  public HttpRequest.Builder request(String path, String... headers) {
    var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path));
    return headers.length == 0 ? request : request.headers(headers);
  }

  public HttpResponse<String> send(HttpRequest.Builder request)
      throws IOException, InterruptedException {
    return CLIENT.send(request.build(), BodyHandlers.ofString());
  }

  public static JsonNode json(HttpResponse<String> response) {
    return JSON.readTree(response.body());
  }
}
