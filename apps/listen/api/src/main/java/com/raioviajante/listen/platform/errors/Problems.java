package com.raioviajante.listen.platform.errors;

import com.raioviajante.listen.platform.RequestIds;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import org.apache.coyote.BadRequestException;
import org.apache.tomcat.util.http.InvalidParameterException;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.stereotype.Component;
import org.springframework.transaction.CannotCreateTransactionException;
import tools.jackson.databind.json.JsonMapper;

/**
 * Every error the client sees, as RFC 9457. The text depends only on the status: exception messages
 * can quote the request or name internals, so none is ever used.
 */
@Component
public class Problems {

  private static final String FAILURE = Problems.class.getName() + ".failure";

  private final JsonMapper json;

  Problems(JsonMapper json) {
    this.json = json;
  }

  static ProblemDetail of(HttpStatusCode status, String requestId) {
    var problem = ProblemDetail.forStatusAndDetail(status, detail(status.value()));
    var known = HttpStatus.resolve(status.value());
    problem.setTitle(known == null ? "Error" : known.getReasonPhrase());
    problem.setProperty("requestId", requestId);
    return problem;
  }

  /** Keeps an exception that becomes a response, for the request's log line. */
  public static void keep(HttpServletRequest request, Throwable error) {
    request.setAttribute(FAILURE, error);
  }

  /** The exception behind the response, if there was one. */
  public static Optional<Throwable> failure(HttpServletRequest request) {
    return Optional.ofNullable((Throwable) request.getAttribute(FAILURE));
  }

  /** The status for an exception no controller answered: a body can be at fault before one runs. */
  public static HttpStatus status(Throwable error) {
    if (PayloadTooLargeException.causes(error)) {
      return HttpStatus.CONTENT_TOO_LARGE;
    }
    var code =
        switch (error) {
          case InvalidParameterException form -> HttpStatus.resolve(form.getErrorCode());
          case BadRequestException malformed -> HttpStatus.BAD_REQUEST;
          // The database does not answer. A session is read before any controller runs.
          case DataAccessResourceFailureException unreachable -> HttpStatus.SERVICE_UNAVAILABLE;
          case CannotCreateTransactionException unreachable -> HttpStatus.SERVICE_UNAVAILABLE;
          default -> null;
        };
    return code == null ? HttpStatus.INTERNAL_SERVER_ERROR : code;
  }

  /** For filters, which run outside Spring MVC's own error handling. */
  public void write(HttpServletRequest request, HttpServletResponse response, HttpStatus status)
      throws IOException {
    if (response.isCommitted()) {
      return;
    }
    response.resetBuffer();
    response.setStatus(status.value());
    response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
    response.setCharacterEncoding(StandardCharsets.UTF_8);
    json.writeValue(response.getOutputStream(), of(status, RequestIds.of(request)));
  }

  static String detail(int status) {
    return switch (status) {
      case 400 -> "The request could not be understood.";
      case 401 -> "Sign in to continue.";
      case 403 -> "This request is not allowed.";
      case 404 -> "There is nothing here.";
      case 405 -> "This method is not supported here.";
      case 406, 415 -> "This content type is not supported here.";
      case 413 -> "The request is too large.";
      case 429 -> "Too many requests. Try again later.";
      case 503 -> "The service is not ready. Try again later.";
      default ->
          status >= 500
              ? "Something went wrong. The request id identifies it in the logs."
              : "The request could not be completed.";
    };
  }
}
