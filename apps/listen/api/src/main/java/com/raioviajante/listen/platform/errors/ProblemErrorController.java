package com.raioviajante.listen.platform.errors;

import com.raioviajante.listen.platform.RequestIds;
import io.swagger.v3.oas.annotations.Hidden;
import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Errors raised with {@code sendError}, which the servlet container forwards to /error. */
@Hidden
@RestController
class ProblemErrorController implements ErrorController {

  @RequestMapping("${server.error.path:/error}")
  ResponseEntity<ProblemDetail> error(HttpServletRequest request) {
    var code = request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE);
    var status = code instanceof Integer value ? HttpStatus.resolve(value) : null;
    // Without a status nobody was forwarded here: someone asked for /error itself.
    var actual = status == null ? HttpStatus.NOT_FOUND : status;
    return ResponseEntity.status(actual)
        .contentType(MediaType.APPLICATION_PROBLEM_JSON)
        .body(Problems.of(actual, RequestIds.of(request)));
  }
}
