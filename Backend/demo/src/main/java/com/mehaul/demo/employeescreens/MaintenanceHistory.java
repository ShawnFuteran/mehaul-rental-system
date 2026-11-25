package com.mehaul.demo.employeescreens;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.*;
import org.springframework.stereotype.Component;
import com.mehaul.demo.core.ClientVars;
import com.mehaul.demo.core.Screen;

/**
 * Backend for EmployeeApp/MaintenanceHistory
 *
 * load:   api("MaintenanceHistory", "load", {})
 *   -> { orders: [...], employees: [...], levels: {1: "Check", ...} } for the form dropdowns
 * select: api("MaintenanceHistory", "select", {vehicle_id?, order_id?})
 *   -> every maintenance record (optionally for one vehicle / order), newest first
 * edit:   api("MaintenanceHistory", "edit", {id})            -> one record
 * insert: api("MaintenanceHistory", "insert", {order_id, employee_id, maintenance_level, est_complete_date, report_md})
 *   -> {id}  (vehicle_id is taken from the order, so it always matches the order history)
 * update: api("MaintenanceHistory", "update", {id, ...same fields as insert}) -> {updated}
 * delete: api("MaintenanceHistory", "delete", {id})          -> {deleted}
 */
@Component("MaintenanceHistory")
public class MaintenanceHistory extends Screen {

    // MaintenanceHistory.maintenance_level is stored as a number
    private static final Map<Integer, String> LEVELS = Map.of(
        1, "Check", 2, "Minor", 3, "Major"
    );

    private static final String SELECT_SQL = """
        SELECT
            MaintenanceHistory.id,
            MaintenanceHistory.vehicle_id,
            MaintenanceHistory.order_id,
            MaintenanceHistory.employee_id,
            MaintenanceHistory.maintenance_level,
            MaintenanceHistory.est_complete_date,
            MaintenanceHistory.report_md,
            VehicleType.name AS vehicle_name,
            CONCAT(Employee.first_name, ' ', Employee.last_name) AS employee_name,
            ReservationHistory.user_id AS customer_id,
            ReservationHistory.pickup_date,
            ReservationHistory.return_date
        FROM MaintenanceHistory
        JOIN VehicleInventory   ON VehicleInventory.id   = MaintenanceHistory.vehicle_id
        JOIN VehicleType        ON VehicleType.id        = VehicleInventory.type_id
        JOIN User AS Employee   ON Employee.id           = MaintenanceHistory.employee_id
        JOIN ReservationHistory ON ReservationHistory.id = MaintenanceHistory.order_id
        """;

    @Override
    public Object load(ClientVars vars) {
        List<Map<String, Object>> orders = query("""
            SELECT
                ReservationHistory.id,
                ReservationHistory.vehicle_id,
                ReservationHistory.user_id,
                ReservationHistory.pickup_date,
                ReservationHistory.return_date,
                VehicleType.name AS vehicle_name
            FROM ReservationHistory
            JOIN VehicleInventory ON VehicleInventory.id = ReservationHistory.vehicle_id
            JOIN VehicleType      ON VehicleType.id      = VehicleInventory.type_id
            ORDER BY ReservationHistory.id DESC
            """);

        List<Map<String, Object>> employees = query("""
            SELECT id, first_name, last_name
            FROM User
            WHERE is_employee = 1
            ORDER BY last_name, first_name
            """);

        return Map.of("orders", orders, "employees", employees, "levels", LEVELS);
    }

    @Override
    public Object select(ClientVars vars) {
        StringBuilder sql = new StringBuilder(SELECT_SQL).append(" WHERE 1=1");
        List<Object> binds = new ArrayList<>();

        if (vars.has("vehicle_id")) {
            sql.append(" AND MaintenanceHistory.vehicle_id = ?");
            binds.add(vars.getInt("vehicle_id"));
        }
        if (vars.has("order_id")) {
            sql.append(" AND MaintenanceHistory.order_id = ?");
            binds.add(vars.getInt("order_id"));
        }
        sql.append(" ORDER BY MaintenanceHistory.est_complete_date DESC, MaintenanceHistory.id DESC");

        return query(sql.toString(), binds.toArray());
    }

    @Override
    public Object edit(ClientVars vars) {
        Map<String, Object> row = queryOne(SELECT_SQL + " WHERE MaintenanceHistory.id = ?", requireInt(vars, "id"));
        if (row == null) throw badRequest("Maintenance record not found");
        return row;
    }

    @Override
    public Object insert(ClientVars vars) {
        Number id = insertRow("MaintenanceHistory", validated(vars));
        return Map.of("id", id);
    }

    @Override
    public Object update(ClientVars vars) {
        int id = requireInt(vars, "id");
        int changed = updateRow("MaintenanceHistory", id, validated(vars));
        if (changed == 0) throw badRequest("Maintenance record #" + id + " not found");
        return Map.of("updated", changed);
    }

    @Override
    public Object delete(ClientVars vars) {
        int id = requireInt(vars, "id");
        int deleted = deleteRow("MaintenanceHistory", id);
        if (deleted == 0) throw badRequest("Maintenance record #" + id + " not found");
        return Map.of("deleted", deleted);
    }

    // ===== Validation =====

    /**
     * Checks the form values and returns the columns to save.
     * vehicle_id is looked up from the order so a record can't point at the wrong vehicle.
     */
    private Map<String, Object> validated(ClientVars vars) {
        int orderId = requireInt(vars, "order_id");
        Map<String, Object> order = queryOne("SELECT vehicle_id FROM ReservationHistory WHERE id = ?", orderId);
        if (order == null) throw badRequest("Order #" + orderId + " does not exist");

        int employeeId = requireInt(vars, "employee_id");
        Map<String, Object> employee = queryOne("SELECT is_employee FROM User WHERE id = ?", employeeId);
        if (employee == null) throw badRequest("User #" + employeeId + " does not exist");
        if (!isTrue(employee.get("is_employee"))) throw badRequest("User #" + employeeId + " is not an employee");

        int level = requireInt(vars, "maintenance_level");
        if (!LEVELS.containsKey(level)) throw badRequest("Maintenance level must be one of " + LEVELS);

        LocalDate estDate;
        try {
            estDate = LocalDate.parse(vars.require("est_complete_date"));
        } catch (DateTimeParseException e) {
            throw badRequest("Estimated completion date must be yyyy-mm-dd");
        }

        String report = vars.require("report_md");

        Map<String, Object> values = new LinkedHashMap<>();
        values.put("order_id", orderId);
        values.put("vehicle_id", order.get("vehicle_id"));
        values.put("employee_id", employeeId);
        values.put("maintenance_level", level);
        values.put("est_complete_date", estDate);
        values.put("report_md", report);
        return values;
    }

    private static int requireInt(ClientVars vars, String key) {
        vars.require(key);
        return vars.getInt(key);
    }

    // MySQL BOOLEAN comes back as Boolean or a number depending on the driver
    private static boolean isTrue(Object v) {
        if (v instanceof Boolean b) return b;
        if (v instanceof Number n) return n.intValue() != 0;
        return v != null && "true".equalsIgnoreCase(v.toString());
    }
}
