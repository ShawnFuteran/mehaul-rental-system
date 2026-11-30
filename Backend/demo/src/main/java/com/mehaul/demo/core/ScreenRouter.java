package com.mehaul.demo.core;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * The one web endpoint every screen goes through. You shouldn't need to edit this file.
 *
 * Request:  POST /api/{screen}/{action} with the client vars as a JSON body
 *           e.g. POST /api/BrowseVehicles/select  {"type": "Truck", "date": "2026-11-05"}
 * Response: whatever that screen's action returned, as JSON
 */
@RestController // Methods below answer web requests and return JSON
@CrossOrigin(origins = "*") // Allows the JS website (on a different address/port) to call this server
public class ScreenRouter {

    // Every screen, by the name in its @Component("..."). Spring fills this in at startup
    private final Map<String, Screen> screens;

    public ScreenRouter(Map<String, Screen> screens){
        this.screens = screens;
    }

    @PostMapping("/api/{screen}/{action}")
    public Object handle(@PathVariable String screen, @PathVariable String action,
                         @RequestBody(required = false) Map<String, Object> body){
        Screen s = screens.get(screen);
        if(s == null){
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown screen: " + screen + ". Screens: " + screens.keySet());
        }

        ClientVars vars = new ClientVars(body);

        return switch (action) {
            case "load"   -> s.load(vars);
            case "select" -> s.select(vars);
            case "add"    -> s.add(vars);
            case "insert" -> s.insert(vars);
            case "edit"   -> s.edit(vars);
            case "update" -> s.update(vars);
            case "delete" -> s.delete(vars);
            default -> throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown action: " + action);
        };
    }
}
