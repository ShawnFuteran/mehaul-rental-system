package com.mehaul.demo;

import java.util.List;
import java.util.Map;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Main class for the MeHAUL backend
 *
 * Starts a web server on the port set in application.properties (server.port)
 * and waits for requests from the JS website.
 *
 * How a request flows:
 *   JS:   api("BrowseVehicles", "select", {type: "Truck"})
 *   ->    POST /api/BrowseVehicles/select
 *   ->    core/ScreenRouter.java finds the screen named "BrowseVehicles"
 *   ->    screens/BrowseVehicles.java select(vars) runs and returns rows as JSON
 *
 * To add a new screen, see core/Screen.java
 */
@SpringBootApplication // Marks this as the Spring Boot app; Spring finds every class in this package and below
public class App {

    // Tables printed by the startup check below
    private static final List<String> TABLES = List.of(
        "VehicleType", "VehicleStatus", "VehicleInventory", "MaintenanceHistory", "Location", "User", "ReservationHistory"
    );

	public static void main(String[] args) {

        //Starts and connects to the database. Server keeps running and listening on the port after main finishes
        ConfigurableApplicationContext ctx = SpringApplication.run(App.class, args);
        JdbcTemplate jdbc = ctx.getBean(JdbcTemplate.class);

        // Startup check: print every table once to confirm the database connection works
        for (String table : TABLES) {
            List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM `" + table + "`");
            System.out.println("===== " + table + " (" + rows.size() + " rows) =====");
            rows.forEach(System.out::println);
        }
	}
}
