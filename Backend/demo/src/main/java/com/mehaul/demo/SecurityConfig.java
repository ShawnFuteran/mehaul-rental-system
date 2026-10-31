package com.mehaul.demo;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .cors(Customizer.withDefaults())       // use the @CrossOrigin settings
            .csrf(csrf -> csrf.disable())          // so later POSTs (reserve) work from the page
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/mehaul/search").permitAll()
                .anyRequest().authenticated());
        return http.build();
    }
}