package com.raioviajante.listen.platform.errors;

import java.io.IOException;

/** Thrown while a body is read past the limit; an IOException, so that every reader passes it on. */
public class PayloadTooLargeException extends IOException {

  private static final long serialVersionUID = 1L;

  public PayloadTooLargeException() {
    super("request body over the limit");
  }

  static boolean causes(Throwable error) {
    for (var cause = error; cause != null; cause = cause.getCause()) {
      if (cause instanceof PayloadTooLargeException) {
        return true;
      }
    }
    return false;
  }
}
