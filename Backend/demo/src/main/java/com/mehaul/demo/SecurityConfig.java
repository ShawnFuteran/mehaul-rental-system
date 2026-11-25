package com.mehaul.demo;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Security rules for the MeHAUL backend
 * 
 * Spring Security checks every incoming request against these rules
 * before it reaches core/ScreenRouter.java
 */
@Configuration
public class SecurityConfig {

    /**
     * Defines which requests are allowed and how they are checked
     * 
     * /api/** (every screen action) is open to everyone (no login needed) for now.
     * Every other URL requires the user to be logged in.
     * @param http
     * @return
     * @throws Exception
     */
    @Bean // Spring uses the object this method returns as the app's security setup
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .cors(Customizer.withDefaults()) // use the @CrossOrigin settings
            .csrf(csrf -> csrf.disable()) // so later POSTs (reserve) work from the page
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/**", "/error", "/confirm").permitAll() // screen actions + error messages: no login required
                .anyRequest().authenticated()); //everything else: login required
        return http.build();
    }
}