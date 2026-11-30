package com.mehaul.demo.screens;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.mehaul.demo.core.ClientVars;
import com.mehaul.demo.core.Screen;

/**
 * Backend for Frontend/BrowseVehicles
 *
 * select: api("BrowseVehicles", "select", {type: "Truck", date: "2026-11-05"})
 *   -> every vehicle type in that category, with whether one can be picked up that day
 */
@Component("BrowseVehicles") // the screen name the JS uses
public class BrowseVehicles extends Screen {

    // Dropdown value -> pattern matched against VehicleType.name
    private static final Map<String, String> CATEGORIES = Map.of(
        "Any",   "%%",
        "Truck",   "%Truck%",
        "Trailer", "%Trailer%",
        "Van",     "Van"
    );

    // VehicleType.size is stored as a number
    private static final Map<Integer, String> SIZE_LABELS = Map.of(
        1, "Small", 2, "Medium", 3, "Large", 4, "Extra Large"
    );

    @Override
    public Object select(ClientVars vars) {
        String type_name_pattern = CATEGORIES.get(vars.require("type"));
        if(type_name_pattern == null) throw badRequest("Unknown vehicle type: " + vars.getString("type"));
        String date = vars.require("date");

        // available = at least one unit of this type has status "Available" and no reservation covering the date (pickup_date <= date <= return_date)
        String sql = """
            SELECT
                VehicleType.id,
                VehicleType.name,
                VehicleType.size,
                VehicleType.capacity,
                VehicleType.price,
                (SELECT COUNT(*) FROM VehicleInventory
                JOIN VehicleStatus ON VehicleStatus.id = VehicleInventory.status
                WHERE VehicleInventory.type_id = VehicleType.id AND VehicleStatus.name = 'Available'
                AND NOT EXISTS (SELECT 1 FROM ReservationHistory WHERE ReservationHistory.vehicle_id = VehicleInventory.id
                AND ReservationHistory.pickup_date <= ? AND ReservationHistory.return_date >= ?)) AS available_count
            FROM VehicleType
            WHERE VehicleType.name LIKE ?
            ORDER BY VehicleType.size, VehicleType.name
            """;
        List<Map<String, Object>> rows = query(sql, date, date, type_name_pattern); // one value per ? in the SQL, in order. (VehicleType.name LIKE type_name)

        // Turn database values into what the cards show
        for (Map<String, Object> row : rows) {
            row.put("size", SIZE_LABELS.getOrDefault(((Number) row.get("size")).intValue(), "Unknown size"));
            row.put("available", ((Number) row.remove("available_count")).intValue() > 0); // tempaory, we dont really have all the info for availability yet
        }
        return rows;
    }
}
