package com.mehaul.demo;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class Email {

    // The 4 types of emails that can be triggered
    public enum Type {
        CANCELLATION(
            "Your reservation has been cancelled",
            "Hi {name},\n\nYour reservation #{id} for the {vehicle} ({pickup} to {return}) has been cancelled.\n\n If you didn't cancel this, please contact us.\n"),

        RESERVATION_CONFIRMED(
            "Your reservation is confirmed",
            "Hi {name},\n\nYour reservation was successful.\n\n Reservation #: {id}\nVehicle: {vehicle}\nPickup date: {pickup}\nReturn date: {return}"),

        PASSWORD_CHANGED(
            "Your password was changed",
            "Hi {name},\n\nYour password was just changed. If this wasn't you, contact us immediately.\n"),

        CONFIRM_EMAIL(
            "Please confirm your email",
            "Hi {name},\n\nConfirm your email by clicking this link:\n{link}\n");

        private final String subject;
        private final String body;

        Type(String subject, String body) {
            this.subject = subject;
            this.body = body;
        }

        public String subject() {
            return subject;
        }

        public String render(Map<String, String> vars) {
            String result = body;
            for (var e : vars.entrySet()) {
                result = result.replace("{" + e.getKey() + "}", e.getValue());
            }
            return result;
        }
    }

    private static final Logger log = LoggerFactory.getLogger(Email.class);

    private final JavaMailSender mailSender;
    private final String from;

    public Email(JavaMailSender mailSender, @Value("${app.mail.from}") String from) {
        this.mailSender = mailSender;
        this.from = from;
    }

    // Sends a email based on the type, to the user that triggered it
    @Async
    public void send(Type type, String to, Map<String, String> vars) {
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(from);
            msg.setTo(to);
            msg.setSubject(type.subject());
            msg.setText(type.render(vars));
            mailSender.send(msg);
            log.info("Sent {} email to {}", type, to);
        } catch (Exception e) {
            log.error("Failed to send {} email to {}: {}", type, to, e.getMessage());
        }
    }
}
