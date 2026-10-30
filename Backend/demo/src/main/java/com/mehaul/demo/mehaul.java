package com.mehaul.demo;

import java.util.Map;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.jspecify.annotations.Nullable;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.http.HttpStatus;

@SpringBootApplication
@RestController 
@CrossOrigin(origins = "*")
public class mehaul {

    private static final List<String> TABLES = List.of(
        "VehicleType", "VehicleStatus", "VehicleInventory", "MaintenanceHistory", "Location", "User", "ReservationHistory"
    );

    private final JdbcTemplate jdbc;

    public mehaul(JdbcTemplate jdbc){
        this.jdbc = jdbc;
    }

	public static void main(String[] args) {

        ConfigurableApplicationContext ctx = SpringApplication.run(mehaul.class, args);
        JdbcTemplate jdbc = ctx.getBean(JdbcTemplate.class);

        for (String table : TABLES) {
            List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM " + table);
            System.out.println("===== " + table + " (" + rows.size() + " rows) =====");
            rows.forEach(System.out::println);
        }
	}

    @GetMapping("mehaul/{table}")
    public List<Map<String,Object>> readTable(@PathVariable String table){
        if(!TABLES.contains(table)){
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown table: " + table);
        }
        return jdbc.queryForList("SELECT * FROM `" + table + "`");
    }

    @GetMapping("/megaul/search")
    public Map<String, Object> search(@RequestBody Map<String, Object> data){
        System.out.println("Received from JS: " + data);
        return Map.of("status", "received", "data", data);
    }

    public static void filterPulls(){

    }
}
