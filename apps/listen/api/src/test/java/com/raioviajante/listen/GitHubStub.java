package com.raioviajante.listen;

import static com.github.tomakehurst.wiremock.client.WireMock.aResponse;
import static com.github.tomakehurst.wiremock.client.WireMock.equalTo;
import static com.github.tomakehurst.wiremock.client.WireMock.get;
import static com.github.tomakehurst.wiremock.client.WireMock.okJson;
import static com.github.tomakehurst.wiremock.client.WireMock.post;

import com.github.tomakehurst.wiremock.WireMockServer;
import com.github.tomakehurst.wiremock.core.WireMockConfiguration;

/** GitHub's side of the sign-in, with the shape of its real answers. */
public final class GitHubStub {

  public static final String TOKEN = "gho_token-secret";
  public static final String CLIENT_SECRET = "client-secret-of-the-stub";

  private final WireMockServer server =
      new WireMockServer(WireMockConfiguration.options().dynamicPort().bindAddress("127.0.0.1"));

  public GitHubStub() {
    server.start();
  }

  public WireMockServer server() {
    return server;
  }

  public String authorizeUri() {
    return server.baseUrl() + "/login/oauth/authorize";
  }

  public String tokenUri() {
    return server.baseUrl() + "/login/oauth/access_token";
  }

  public String userUri() {
    return server.baseUrl() + "/user";
  }

  /** The person at the browser signs in as this account. */
  public void account(long id, String login, String name) {
    server.resetAll();
    server.stubFor(
        post("/login/oauth/access_token")
            .willReturn(
                okJson(
                    "{\"access_token\":\"%s\",\"token_type\":\"bearer\",\"scope\":\"\"}"
                        .formatted(TOKEN))));
    server.stubFor(
        get("/user")
            .withHeader("Authorization", equalTo("Bearer " + TOKEN))
            .willReturn(
                okJson(
                    """
                    {"id": %d, "login": "%s", "name": %s, "type": "User",
                     "email": "public@example.com", "company": null, "followers": 3}
                    """
                        .formatted(id, login, name == null ? "null" : '"' + name + '"'))));
  }

  /** GitHub answers a bad code with a 200. */
  public void refusesTheCode() {
    server.resetAll();
    server.stubFor(
        post("/login/oauth/access_token")
            .willReturn(
                okJson(
                    """
                    {"error": "bad_verification_code", "error_description": "The code is incorrect."}
                    """)));
  }

  public void isDown() {
    server.resetAll();
    server.stubFor(post("/login/oauth/access_token").willReturn(aResponse().withStatus(503)));
  }

  public void takesTooLong() {
    account(1, "someone", null);
    server.stubFor(
        get("/user").willReturn(okJson("{\"id\":1816,\"login\":\"mary\"}").withFixedDelay(2000)));
  }

  /** The code was good, and then who it belongs to could not be read. */
  public void losesTheAccount() {
    account(1, "someone", null);
    server.stubFor(get("/user").willReturn(aResponse().withStatus(500).withBody("oops")));
  }
}
