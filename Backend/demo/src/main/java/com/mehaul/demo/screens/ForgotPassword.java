package com.mehaul.demo.screens;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

import com.mehaul.demo.Email;
import com.mehaul.demo.core.ClientVars;
import com.mehaul.demo.core.Screen;

/**
 * Backend for Frontend/ForgotPassword  (opened from "Forgot password?" on Login)
 *
 * update: api("ForgotPassword", "update", {email: "...", new_password: "..."})
 *   -> sets a new password for the account with that email.
 *      Only the password changes; name and email stay the same.
 */
@Component("ForgotPassword") // the screen name the JS uses
public class ForgotPassword extends Screen {

    private static final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    @Autowired private Email mailer;

    // allows the user to change the password of the account they lost
    @Override
    public Object update(ClientVars vars) {
        String email        = vars.require("email").trim();
        String new_password = vars.require("new_password");

        // Same rule as Account Settings
        if (new_password.length() < 8) throw badRequest("New password must be at least 8 characters");

        // queries the sql server for user data to change the password
        Map<String, Object> user = queryOne("SELECT id, email, first_name FROM User WHERE email = ?", email);
        if (user == null) throw badRequest("No account uses that email");

        // Same as Account Settings: store only the BCrypt hash
        updateRow("User", ((Number) user.get("id")).intValue(),
                  Map.of("password_hash", encoder.encode(new_password)));

        // sends a email to the user that their account password was changed
        mailer.send(Email.Type.PASSWORD_CHANGED, (String) user.get("email"), Map.of("name", (String) user.get("first_name")));

        return Map.of("reset", true);
    }
}
