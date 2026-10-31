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

/**
 * Main class for the MeHAUL backend
 * 
 * Starts a web server on the port set in application.properties (server.port)
 * and waits for requests from the JS website. Each request is turned into a 
 * SQL query, run on the MeHAULdb MySQL database, and the resulting rows are
 * sent back to the website as JSON
 * mehaul
 */
@SpringBootApplication // Marks this as the Spring Boot app; Spring sets up everything from here
@RestController // Methods below answer web requests and returns JSON
@CrossOrigin(origins = "*") // Allows the JS website (on a different address/port) to call this server
public class mehaul {

    //List of filters that the website is allowed to read. Any that are not in this list wont be inserted into the SQL query
    private static final List<String> TABLES = List.of(
        "VehicleType", "VehicleStatus", "VehicleInventory", "MaintenanceHistory", "Location", "User", "ReservationHistory"
    );

    //Runs SQL on the database. Connection details come from application.properties
    private final JdbcTemplate jdbc;

    //Spring calls this automatically at startup and passes in the databse connection
    public mehaul(JdbcTemplate jdbc){
        this.jdbc = jdbc;
    }

	public static void main(String[] args) {

        //Starts and connects to the database. Server keeps running and listening on the port after main finishes
        ConfigurableApplicationContext ctx = SpringApplication.run(mehaul.class, args);
        JdbcTemplate jdbc = ctx.getBean(JdbcTemplate.class);

        // Startup check: print every table once to confirm the database connection works
        for (String table : TABLES) {
            List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM " + table);
            System.out.println("===== " + table + " (" + rows.size() + " rows) =====");
            rows.forEach(System.out::println);
        }
	}

    /**
     * Returns every row of one table.
     * Request: GET /mehaul/{table} e.g. /mehaul/VehicleType
     * Response: list of rows as JSON, or 404 if the table isn't in TABLES
     * @param table
     * @return
     */
    @GetMapping("mehaul/{table}")
    public List<Map<String,Object>> readTable(@PathVariable String table){
        if(!TABLES.contains(table)){
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown table: " + table);
        }
        return jdbc.queryForList("SELECT * FROM `" + table + "`");
    }

    /**
     * Search endpoint the JS website calls within filters
     * Request: POST /mehaul/search with a JSON body (See filterPulls for the format)
     * Response: the matching rows as JSON
     * @param data
     * @return
     */
    @PostMapping("/mehaul/search")
    public List<Map<String, Object>> search(@RequestBody Map<String, Object> data){
        System.out.println("Received from JS: " + data);
        return filterPulls(data);
    }

    /**
     * Builds and runs a SELECT query from the filters sent by the website.
     * Expected request format:
     * {
     *   "table": "VehicleType",
     *   "filters": {"size":15, "price": {"min": 50, "max":100}},
     *   "sortBy": "price",
     *   "dir": "desc"
     * }
     * 
     * Filter values are passed to MySQL as ? parameters, never pasted into the SQL
     * text, so values from the website can't change the query (prevents SQL injection)
     * Table and column names are checked against the real datbase before use
     * @param request the JSON body from the website as a Map
     * @return the rows that match the filters
     */
    @SuppressWarnings("unchecked") // the cast of "filters" to a Map below is safe for JSON objects
    public List<Map<String, Object>> filterPulls(Map<String, Object> request){
        // Get the table name and make sure its allowed
        String table = (String) request.get("table");
        if(table == null || !TABLES.contains(table)){
            throw badRequest("Unknown table: " + table);
        }

        // real column names of this table, used to validate filters and sorting
        Set<String> columns = columnsOf(table);

        // start the query. "WHERE 1=1" is always true; it lets every filter below
        // be added the same way with "AND..."
        StringBuilder sql = new StringBuilder("SELECT * FROM `" + table + "` WHERE 1=1");
        List<Object> values = new ArrayList<>();

        // Filters are optional; use an empty map if none were sent
        Map<String, Object> filters = (Map<String, Object>) request.getOrDefault("filters", Map.of());

        // add one condition to the query for each filter
        for (Map.Entry<String, Object> filter: filters.entrySet()) {
            String column = filter.getKey();
            Object value = filter.getValue();

            // Only allow real column names
            if(!columns.contains(column)){
                throw badRequest("Unknown column '" + column + "' in " + table + ". Columns: " + columns);
            }

            // Range filter, e.g. "price": {"min": 50, "max": 100}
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
                // Exact match filter, e.g. "size": 15
                sql.append(" AND `").append(column).append("` = ?");
                values.add(value);
            }
        }

        // Optional sorting, e.g. "sortBy": "price", "dir": "desc"
        Object sortBy = request.get("sortBy");
        if(sortBy != null){
            // Only allow sorting by a real column
            if(!columns.contains(sortBy.toString())){
                throw badRequest("Can't sort by '" + sortBy + "'. Columns: " + columns);
            }
            //Anything other than "desc" sorts ascending
            String dir = "desc".equalsIgnoreCase(String.valueOf(request.get("dir"))) ? "DESC" : "ASC";
            sql.append(" ORDER BY `").append(sortBy).append("` ").append(dir);
        }

        // Run the query: the  MySQL driver fills each ? with the matching value
        System.out.println("Running: " + sql + " values: " + values);
        return jdbc.queryForList(sql.toString(), values.toArray());
    }

    /**
     * Gets the column names of a table from MySQL
     * "LIMIT 0" returns no rows, only the column info
     * @param table to look up (must already be checked against TABLES)
     * @return the table's column names
     */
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

    /**
     * Creates a "400 Bad Request" error to send back to the website
     * @param message explanation shown to the caller
     * @return
     */
    private static ResponseStatusException badRequest(String message){
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
