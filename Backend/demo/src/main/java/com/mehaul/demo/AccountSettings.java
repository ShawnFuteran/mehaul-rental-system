package com.mehaul.demo;

import java.util.Map;
import java.util.LinkedHashMap;
import org.springframework.stereotype.Component;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.beans.factory.annotation.Autowired;
import com.mehaul.demo.core.ClientVars;
import com.mehaul.demo.core.Screen;

/**
 * Backend for Frontend/AccountSettings
 *
 * edit:   api("AccountSettings", "edit", {user_id: 3})
 *   -> the user's current name, email and sign-up date (to fill the form)
 *
 * update: api("AccountSettings", "update", {user_id: 3, current_password: "...",
 *                                          first_name: "...", last_name: "...", email: "...",
 *                                          new_password: ""   <- optional, blank = keep old one})
 *   -> saves the changes and sends back the updated name and email
 *
 * Every save needs the user's current password, so nobody can change an
 * account just by knowing its id.
 */
@Component("AccountSettings") // the screen name the JS uses
public class AccountSettings extends Screen {

    private static final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    @Autowired private Email mailer;
    @Override
    public Object edit(ClientVars vars) {
        int user_id = requireId(vars);

        Map<String, Object> user = queryOne(
            "SELECT first_name, last_name, email, registration_date FROM User WHERE id = ?", user_id);
        if (user == null) throw badRequest("Account not found");

        return user;
    }

    @Override
    public Object update(ClientVars vars) {
        int user_id        = requireId(vars);
        String first_name  = clean(vars.require("first_name"), "First name");
        String last_name   = clean(vars.require("last_name"), "Last name");
        String email       = clean(vars.require("email"), "Email").toLowerCase();
        String current     = vars.require("current_password");
        String new_password = vars.getString("new_password"); // null if left blank

        if (!email.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")) throw badRequest("Please enter a valid email");
        if (new_password != null && new_password.length() < 8) throw badRequest("New password must be at least 8 characters");

        // 1. Check the current password
        Map<String, Object> user = queryOne("SELECT password_hash, email, first_name FROM User WHERE id = ?", user_id);
        if (user == null) throw badRequest("Account not found");
        if (!encoder.matches(current, (String) user.get("password_hash"))) throw badRequest("Current password is incorrect");

        // 2. Email must not belong to someone else (User.email is UNIQUE)
        if (queryOne("SELECT id FROM User WHERE email = ? AND id <> ?", email, user_id) != null) {
            throw badRequest("That email is already used by another account");
        }

        // 3. Save. Only change the password if a new one was typed
        Map<String, Object> changes = new LinkedHashMap<>();
        changes.put("first_name", first_name);
        changes.put("last_name", last_name);
        changes.put("email", email);
        if (new_password != null) changes.put("password_hash", encoder.encode(new_password));
        updateRow("User", user_id, changes);
        if(new_password != null) {
            mailer.send(Email.Type.PASSWORD_CHANGED, (String) user.get("email"), Map.of("name", (String) user.get("first_name")));
        }

        return Map.of("id", user_id, "first_name", first_name, "last_name", last_name, "email", email);
    }

    // ===== Small helpers =====

    private static int requireId(ClientVars vars) {
        Integer id = vars.getInt("user_id");
        if (id == null) throw badRequest("Please log in again");
        return id;
    }

    // Trims the value and keeps it within the database's 100-character columns
    private static String clean(String value, String label) {
        String v = value.trim();
        if (v.isEmpty()) throw badRequest(label + " can't be empty");
        if (v.length() > 100) throw badRequest(label + " is too long (max 100 characters)");
        return v;
    }
}
