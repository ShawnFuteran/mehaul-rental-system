package com.mehaul.demo;

import java.time.LocalDateTime;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ConfirmController {
    private final JdbcTemplate jdbc;

    public ConfirmController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/confirm")
    public String confirm(@RequestParam String token) {
        int updated = jdbc.update(
            "UPDATE User SET email_verified = TRUE, verification_token = NULL, verification_expires = NULL " +
            "WHERE verification_token = ? AND verification_expires > ?",
            token, LocalDateTime.now());

        return updated == 1
            ? "Email confirmed. You can now log in."
            : "This link is invalid or has expired.";
    }
}
