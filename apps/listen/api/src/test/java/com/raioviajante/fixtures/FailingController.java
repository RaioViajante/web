package com.raioviajante.fixtures;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Endpoints that misbehave on purpose. Outside the application's package, so nothing scans it. */
@RestController
@RequestMapping("/test")
public class FailingController {

  public record Note(String text) {}

  /** Puts everything it was given in a library's log line, an exception and its cause. */
  @PostMapping("/notes/{id}")
  Note fail(@PathVariable String id, @RequestBody Note note, HttpServletRequest request) {
    var everything =
        "%s %s %s %s %s"
            .formatted(
                id,
                note.text(),
                request.getQueryString(),
                request.getHeader("X-Forwarded-For"),
                request.getHeader("Cookie"));
    LoggerFactory.getLogger("org.example.Library").warn("could not save {}", everything);
    throw new IllegalStateException(everything, new IllegalArgumentException(everything));
  }

  @PostMapping("/echo")
  Note echo(@RequestBody Note note) {
    return note;
  }

  @GetMapping("/slow")
  Note slow() throws InterruptedException {
    Thread.sleep(150);
    return new Note("slow");
  }

  @GetMapping("/session")
  void session(HttpServletRequest request) {
    request.getSession(true);
  }
}
