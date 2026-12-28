package com.raioviajante.listen.platform.errors;

import com.raioviajante.listen.platform.RequestIds;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Turns anything a controller throws into a problem, and keeps the exception for the log line. */
@RestControllerAdvice
class ProblemHandler extends ResponseEntityExceptionHandler {

  @ExceptionHandler
  ResponseEntity<Object> unexpected(Exception error, WebRequest request) {
    return handleExceptionInternal(
        error, null, new HttpHeaders(), HttpStatus.INTERNAL_SERVER_ERROR, request);
  }

  /** Spring Security answers these itself (SecurityConfiguration). */
  @ExceptionHandler({AccessDeniedException.class, AuthenticationException.class})
  void security(RuntimeException error) {
    throw error;
  }

  @Override
  protected ResponseEntity<Object> handleExceptionInternal(
      Exception error,
      Object ignored,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    var http = ((ServletWebRequest) request).getRequest();
    var actual = PayloadTooLargeException.causes(error) ? HttpStatus.CONTENT_TOO_LARGE : status;
    Problems.keep(http, error);
    var answer = new HttpHeaders(headers);
    answer.setContentType(MediaType.APPLICATION_PROBLEM_JSON);
    return new ResponseEntity<>(Problems.of(actual, RequestIds.of(http)), answer, actual);
  }
}
