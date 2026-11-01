package com.mehaul.demo.screens;

import java.util.*;
import org.springframework.stereotype.Component;
import com.mehaul.demo.core.ClientVars;
import com.mehaul.demo.core.Screen;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/**
 * Backend for Frontend/CreateAccount
 *
 * select: api("CreateAccount", "select", {type: "Truck", date: "2026-11-05"})
 *   -> every vehicle type in that category, with whether one can be picked up that day
 */
@Component("CreateAccount") // the screen name the JS uses
public class CreateAccount extends Screen {
    private static final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    @Override

    public Object insert(ClientVars vars) {
        String first_name = vars.require("first_name");
        String last_name = vars.require("last_name");
        String email = vars.require("email");
        String password_hash = encoder.encode(vars.require("password"));

        System.out.println("inserting");

        Number new_id = insertRow("User", Map.of( // <--- inserts row into User.sql
            "first_name", first_name,
            "last_name", last_name,
            "email", email,
            "password_hash", password_hash,
            "is_employee", false,
            "registration_date", java.time.LocalDate.now()
        ));

        return Map.of("id", new_id);
    }
}