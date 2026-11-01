package com.mehaul.demo.screens;

import java.util.*;
import org.springframework.stereotype.Component;
import com.mehaul.demo.core.ClientVars;
import com.mehaul.demo.core.Screen;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/**
 * Backend for Frontend/Login
 *
 * select: api("Login", "select", {type: "Truck", date: "2026-11-05"})
 *   -> every vehicle type in that category, with whether one can be picked up that day
 */
@Component("Login") // the screen name the JS uses
public class Login extends Screen {

    // Dropdown value -> pattern matched against VehicleType.name
    private static final Map<String, String> CATEGORIES = Map.of(
        "Truck",   "%Truck%",
        "Trailer", "%Trailer%",
        "Van",     "Van"
    );

    // VehicleType.size is stored as a number
    private static final Map<Integer, String> SIZE_LABELS = Map.of(
        1, "Small", 2, "Medium", 3, "Large", 4, "Extra Large"
    );

    private static final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    @Override
    public Object select(ClientVars vars) {
        String email = vars.require("email");
        String password = vars.require("password");

        Map<String, Object> user = queryOne(
            "SELECT id, first_name, last_name, is_employee, password_hash FROM User WHERE email = ?", email);

        if (user == null || !encoder.matches(password, (String) user.get("password_hash"))) {
            throw badRequest("Incorrect email or password");
        }

        user.remove("password_hash");
        return user;
    }
}
