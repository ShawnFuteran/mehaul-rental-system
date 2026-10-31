package com.mehaul.demo;

import java.util.*;
import java.sql.ResultSetMetaData;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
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

    @PostMapping("/mehaul/search")
    public List<Map<String, Object>> search(@RequestBody Map<String, Object> data){
        System.out.println("Received from JS: " + data);
        return filterPulls(data);
    }

    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> filterPulls(Map<String, Object> request){
        String table = (String) request.get("table");
        if(table == null || !TABLES.contains(table)){
            throw badRequest("Unknown table: " + table);
        }

        Set<String> columns = columnsOf(table);

        StringBuilder sql = new StringBuilder("SELECT * FROM `" + table + "` WHERE 1=1");
        List<Object> values = new ArrayList<>();

        Map<String, Object> filters = (Map<String, Object>) request.getOrDefault("filters", Map.of());

        for (Map.Entry<String, Object> filter: filters.entrySet()) {
            String column = filter.getKey();
            Object value = filter.getValue();

            if(!columns.contains(column)){
                throw badRequest("Unknown column '" + column + "' in " + table + ". Columns: " + columns);
            }
            if(value instanceof Map<?, ?> range){
                if(range.get("min") != null) {
                    sql.append(" AND `").append(column).append("` >= ?");
                    values.add(range.get("min"));
                }
                if(range.get("max") != null){
                    sql.append(" AND `").append(column).append("` <= ?");
                    values.add(range.get("max"));
                }
            } else {
                sql.append(" AND `").append(column).append("` = ?");
                values.add(value);
            }
        }

        Object sortBy = request.get("sortBy");
        if(sortBy != null){
            if(!columns.contains(sortBy.toString())){
                throw badRequest("Can't sort by '" + sortBy + "'. Columns: " + columns);
            }
            String dir = "desc".equalsIgnoreCase(String.valueOf(request.get("dir"))) ? "DESC" : "ASC";
            sql.append(" ORDER BY `").append(sortBy).append("` ").append(dir);
        }

        System.out.println("Running: " + sql + " values: " + values);
        return jdbc.queryForList(sql.toString(), values.toArray());
    }

    private Set<String> columnsOf(String table){
        return jdbc.query("SELECT * FROM `" + table + "` LIMIT 0", rs -> {
            Set<String> names = new HashSet<>();
            ResultSetMetaData meta = rs.getMetaData();
            for (int i = 1; i <= meta.getColumnCount(); i++){
                names.add(meta.getColumnLabel(i));
            }
            return names;
        });
    }

    private static ResponseStatusException badRequest(String message){
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
