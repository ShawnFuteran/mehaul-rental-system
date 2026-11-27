package com.mehaul.demo.screens;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import com.mehaul.demo.Email;
import com.mehaul.demo.core.ClientVars;
import com.mehaul.demo.core.Screen;

/**
 * Backend for Frontend/ViewVehicle
 *
 * load: api("ViewVehicle", "load", {id: "1"})
 *
 */
@Component("ViewVehicle") // the screen name the JS uses
public class ViewVehicle extends Screen {

    private static final Map<Integer, String> SIZE_LABELS = Map.of(
        1, "Small", 2, "Medium", 3, "Large", 4, "Extra Large"
    );

    @Autowired private Email mailer;
    @Override
    public Object load(ClientVars vars) {
        Number type_id = vars.getInt("id");

        String sql = """
            SELECT
                VehicleType.name,
                VehicleType.size,
                VehicleType.capacity,
                VehicleType.requirements,
                VehicleType.service_fee,
                VehicleType.maintenance_fee,
                VehicleType.price
            FROM VehicleType
            WHERE VehicleType.id=? LIMIT 1
            """;
        List<Map<String, Object>> rows = query(sql, type_id); // one value per ? in the SQL, in order. (VehicleType.id=type_id)

        for (Map<String, Object> row : rows) {
            row.put("size", SIZE_LABELS.getOrDefault(((Number) row.get("size")).intValue(), "Unknown size"));
        }

        return rows;
    }

    @Override
    public Object insert(ClientVars vars) {
        vars.require("type_id"); // requiring these ids bc they actually needed, it throws an error if not there
        vars.require("user_id");
        int type_id       = vars.getInt("type_id");
        int user_id       = vars.getInt("user_id");
        String pickup_date = vars.require("pickup_date");
        String return_date = vars.require("return_date");
        Integer reason     = vars.getInt("reason");
        if (reason == null || reason < 1 || reason > 3) throw badRequest("Please choose a valid reason");

        String sql = """
            SELECT
                VehicleInventory.id
            FROM VehicleInventory
            WHERE VehicleInventory.type_id=? AND VehicleInventory.status=1
            AND NOT EXISTS (SELECT 1 FROM ReservationHistory
                WHERE ReservationHistory.vehicle_id = VehicleInventory.id
                AND ReservationHistory.pickup_date <= ? AND ReservationHistory.return_date >= ?)
            LIMIT 1
            """;
        Map<String, Object> vehicle = queryOne(sql, type_id, return_date, pickup_date);   // one row or null

        
        if (vehicle == null) {
            return Map.of("id", -1);
        }

        Number new_id = insertRow("ReservationHistory", Map.of( // inserts row into ReservationHistory.sql
            "vehicle_id",    vehicle.get("id"),   // map is (colname, value, colname, value, ...) formatted to look readable
            "user_id",       user_id,
            "date_reserved", java.time.LocalDateTime.now(),
            "pickup_date",   pickup_date,
            "return_date",   return_date,
            "rental_reason", reason
        ));

        // // updates the database to say a vehicle is not longer available
        // updateRow("VehicleInventory", vehicle.get("id"), Map.of(
        //     "status", 2
        // ));

        Map<String, Object> info = queryOne("""
            SELECT User.email, User.first_name, VehicleType.name As vehicle_name FROM User, VehicleType
            WHERE User.id = ? AND VehicleType.id = ?
            """, user_id, type_id);
        String email = null;
        if(info != null){
            email = (String) info.get("email");
            mailer.send(Email.Type.RESERVATION_CONFIRMED, email, Map.of(
                "name", (String) info.get("first_name"),
                "id", String.valueOf(new_id),
                "vehicle", (String) info.get("vehicle_name"),
                "pickup", pickup_date,
                "return", return_date
            ));
        }

        return Map.of("id", new_id, "email", email == null ? "" : email);
    }
}
