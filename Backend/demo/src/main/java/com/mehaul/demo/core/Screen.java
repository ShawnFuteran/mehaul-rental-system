package com.mehaul.demo.core;

import java.util.*;
import java.sql.PreparedStatement;
import java.sql.ResultSetMetaData;
import java.sql.Statement;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.web.server.ResponseStatusException;

/**
 * Base class for every screen's backend file (see screens/BrowseVehicles.java)
 *
 * The JS website can call seven actions on a screen:
 *   api("Screen", "load",   vars)  ->  load(vars)    first data the page needs when it opens
 *   api("Screen", "select", vars)  ->  select(vars)  search / read rows
 *   api("Screen", "add",    vars)  ->  add(vars)     get what a "new row" form needs (dropdowns, defaults)
 *   api("Screen", "insert", vars)  ->  insert(vars)  save a new row
 *   api("Screen", "edit",   vars)  ->  edit(vars)    get the row about to be edited (to fill the form)
 *   api("Screen", "update", vars)  ->  update(vars)  save the changes to that row
 *   api("Screen", "delete", vars)  ->  delete(vars)  remove a row
 *
 * A screen only overrides the actions it needs; the rest send an error back.
 * Whatever an action returns is sent to the website as JSON.
 *
 * To add a new screen:
 *   1. Create screens/MyScreen.java:
 *        @Component("MyScreen")            <- the name the JS uses
 *        public class MyScreen extends Screen { ... override actions ... }
 *   2. Nothing else; ScreenRouter finds it automatically.
 *
 * All SQL helpers below pass values to MySQL as ? parameters, never pasted into
 * the SQL text, so values from the website can't change the query (prevents SQL injection)
 */
public abstract class Screen {

    // Runs SQL on the database. Connection details come from application.properties
    @Autowired
    protected JdbcTemplate db;

    // ===== Actions (override the ones this screen needs) =====

    public Object load(ClientVars vars)   { throw notSupported("load"); }
    public Object select(ClientVars vars) { throw notSupported("select"); }
    public Object add(ClientVars vars)    { throw notSupported("add"); }
    public Object insert(ClientVars vars) { throw notSupported("insert"); }
    public Object edit(ClientVars vars)   { throw notSupported("edit"); }
    public Object update(ClientVars vars) { throw notSupported("update"); }
    public Object delete(ClientVars vars) { throw notSupported("delete"); }

    // ===== SQL helpers =====

    /**
     * Runs a SELECT and returns every row
     * e.g. query("SELECT * FROM VehicleType WHERE size = ?", 2)
     */
    protected List<Map<String, Object>> query(String sql, Object... binds){
        System.out.println("Running: " + sql + " values: " + Arrays.toString(binds));
        return db.queryForList(sql, binds);
    }

    /**
     * Runs a SELECT and returns the first row, or null if there are none
     */
    protected Map<String, Object> queryOne(String sql, Object... binds){
        List<Map<String, Object>> rows = query(sql, binds);
        return rows.isEmpty() ? null : rows.get(0);
    }

    /**
     * Builds a WHERE clause from the website's values, one condition per key:
     *   {"size": 2}                         ->  WHERE `size` = ?
     *   {"price": {"min": 50, "max": 100}}  ->  WHERE `price` >= ? AND `price` <= ?
     * Every key must be a real column of the table, otherwise a 400 error is sent back
     *
     * Usage:
     *   Where w = where("VehicleType", vars);
     *   return query("SELECT * FROM VehicleType" + w.sql(), w.binds());
     */
    protected Where where(String table, ClientVars vars){
        Set<String> columns = columnsOf(table);
        StringBuilder sql = new StringBuilder(" WHERE 1=1"); // always true; lets every filter be added with "AND ..."
        List<Object> binds = new ArrayList<>();

        for (Map.Entry<String, Object> filter : vars.asMap().entrySet()) {
            String column = checkColumn(columns, table, filter.getKey());
            Object value = filter.getValue();

            if(value instanceof Map<?, ?> range){
                // Range filter, e.g. "price": {"min": 50, "max": 100}
                if(range.get("min") != null){
                    sql.append(" AND `").append(column).append("` >= ?");
                    binds.add(range.get("min"));
                }
                if(range.get("max") != null){
                    sql.append(" AND `").append(column).append("` <= ?");
                    binds.add(range.get("max"));
                }
            } else {
                // Exact match filter, e.g. "size": 2
                sql.append(" AND `").append(column).append("` = ?");
                binds.add(value);
            }
        }
        return new Where(sql.toString(), binds.toArray());
    }

    /** A WHERE clause and the values for its ? marks, made by where() */
    public record Where(String sql, Object[] binds) {}

    /**
     * Inserts one row and returns the id MySQL generated for it (the table's AUTO_INCREMENT column)
     * e.g. int id = insertRow("Location", Map.of("simple_name", "Kitchener", "city", "Kitchener")).intValue();
     *      -> 3, if ids 1 and 2 already existed
     * @return the new row's id as a Number (use .intValue() for an int),
     *         or null if the table has no AUTO_INCREMENT column
     */
    protected Number insertRow(String table, Map<String, Object> values){
        if(values.isEmpty()) throw badRequest("Nothing to insert into " + table);
        Set<String> columns = columnsOf(table);
        List<String> names = new ArrayList<>();
        for (String key : values.keySet()) {
            names.add("`" + checkColumn(columns, table, key) + "`");
        }

        String sql = "INSERT INTO `" + table + "` (" + String.join(", ", names) + ")"
                   + " VALUES (" + String.join(", ", Collections.nCopies(names.size(), "?")) + ")";
        Object[] binds = values.values().toArray();
        System.out.println("Running: " + sql + " values: " + Arrays.toString(binds));

        GeneratedKeyHolder newId = new GeneratedKeyHolder();
        db.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            for (int i = 0; i < binds.length; i++) ps.setObject(i + 1, binds[i]);
            return ps;
        }, newId);
        return newId.getKey();
    }

    /**
     * Changes the given columns of the row with this id; returns how many rows changed
     * e.g. updateRow("VehicleInventory", 3, Map.of("status", 2))
     */
    protected int updateRow(String table, Object id, Map<String, Object> values){
        if(values.isEmpty()) throw badRequest("Nothing to update in " + table);
        Set<String> columns = columnsOf(table);
        List<String> sets = new ArrayList<>();
        List<Object> binds = new ArrayList<>();
        for (Map.Entry<String, Object> entry : values.entrySet()) {
            sets.add("`" + checkColumn(columns, table, entry.getKey()) + "` = ?");
            binds.add(entry.getValue());
        }
        binds.add(id);
        return execute("UPDATE `" + table + "` SET " + String.join(", ", sets) + " WHERE id = ?", binds.toArray());
    }

    /**
     * Deletes the row with this id; returns how many rows were deleted
     */
    protected int deleteRow(String table, Object id){
        return execute("DELETE FROM `" + table + "` WHERE id = ?", id);
    }

    /**
     * Runs any INSERT / UPDATE / DELETE; returns how many rows changed
     */
    protected int execute(String sql, Object... binds){
        System.out.println("Running: " + sql + " values: " + Arrays.toString(binds));
        return db.update(sql, binds);
    }

    // ===== Errors =====

    /**
     * Creates a "400 Bad Request" error to send back to the website
     * Usage: throw badRequest("Pickup date is required");
     * @param message explanation shown to the caller
     */
    public static ResponseStatusException badRequest(String message){
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException notSupported(String action){
        return badRequest(getClass().getSimpleName() + " does not support '" + action + "'");
    }

    // ===== Internal =====

    /**
     * Gets the column names of a table from MySQL
     * "LIMIT 0" returns no rows, only the column info
     */
    private Set<String> columnsOf(String table){
        return db.query("SELECT * FROM `" + table + "` LIMIT 0", rs -> {
            Set<String> names = new HashSet<>();
            ResultSetMetaData meta = rs.getMetaData();
            for (int i = 1; i <= meta.getColumnCount(); i++){
                names.add(meta.getColumnLabel(i));
            }
            return names;
        });
    }

    // Only allow real column names, since column names can't be ? parameters
    private static String checkColumn(Set<String> columns, String table, String column){
        if(!columns.contains(column)){
            throw badRequest("Unknown column '" + column + "' in " + table + ". Columns: " + columns);
        }
        return column;
    }
}
