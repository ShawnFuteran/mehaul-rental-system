package com.mehaul.demo;

import java.util.List;
import java.util.Map;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.EnableAsync;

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
@EnableAsync
@SpringBootApplication // Marks this as the Spring Boot app; Spring finds every class in this package and below
public class App {

	public static void main(String[] args) {

        //Starts and connects to the database. Server keeps running and listening on the port after main finishes

        // Startup check: print every table once to confirm the database connection works
        try{
            ConfigurableApplicationContext ctx = SpringApplication.run(App.class, args);
            JdbcTemplate jdbc = ctx.getBean(JdbcTemplate.class);
            jdbc.queryForObject("SELECT 1", Integer.class);
            System.out.println("Database Connection: Successful");
        } catch(Exception e){
            System.out.println("Database Connection: Failed");
        }
	}
}
