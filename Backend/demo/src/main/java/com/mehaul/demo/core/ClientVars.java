package com.mehaul.demo.core;

import java.util.*;

/**
 * The values the JS website sent with a request
 *
 * JS:   api("BrowseVehicles", "select", {type: "Truck", date: "2026-11-05"})
 * Java: vars.getString("type")  -> "Truck"
 *       vars.getString("date")  -> "2026-11-05"
 *       vars.has("id")          -> false
 */
public class ClientVars {

    private final Map<String, Object> vars;

    public ClientVars(Map<String, Object> vars){
        this.vars = (vars == null) ? Map.of() : vars;
    }

    /**
     * @return true if the key was sent and isn't null or blank
     */
    public boolean has(String key){
        Object value = vars.get(key);
        return value != null && !value.toString().isBlank();
    }

    /**
     * @return the raw value, or null if it wasn't sent
     */
    public Object get(String key){
        return vars.get(key);
    }

    /**
     * @return the value as text, or null if it wasn't sent
     */
    public String getString(String key){
        return has(key) ? vars.get(key).toString() : null;
    }

    /**
     * @return the value as a whole number, or null if it wasn't sent
     * @throws org.springframework.web.server.ResponseStatusException 400 if it isn't a number
     */
    public Integer getInt(String key){
        if(!has(key)) return null;
        try {
            return Integer.valueOf(vars.get(key).toString().trim());
        } catch (NumberFormatException e){
            throw Screen.badRequest("'" + key + "' must be a whole number");
        }
    }

    /**
     * Same as getString, but sends a 400 error back to the website if the key is missing
     */
    public String require(String key){
        if(!has(key)) throw Screen.badRequest("Missing '" + key + "'");
        return getString(key);
    }

    /**
     * @return every value that was sent, e.g. to pass straight to insertRow()
     */
    public Map<String, Object> asMap(){
        return vars;
    }

    @Override
    public String toString(){
        return vars.toString();
    }
}
