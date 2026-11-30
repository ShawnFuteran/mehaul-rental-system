package com.mehaul.demo.screens;

import java.util.ArrayList;

import org.springframework.stereotype.Component;

import com.mehaul.demo.core.ClientVars;
import com.mehaul.demo.core.Screen;

@Component("VehicleOrderHistory")
public class VehicleOrderHistory extends Screen {

    // loads the order history for the user so they can track what they ordered
    @Override
    public Object load(ClientVars vars) {
        Object userIdObj = vars.get("user_id");
        boolean isEmployee = Boolean.TRUE.equals(vars.get("is_employee"));

        if (isEmployee || userIdObj == null) {
            return new ArrayList<>();
        }

        // Queries the SQL server for the data of the specific user for their order history
        int userId = Integer.parseInt(userIdObj.toString().trim());
        String sql = String.format("""
            SELECT
                ReservationHistory.id AS order_id,
                ReservationHistory.vehicle_id,
                VehicleType.name AS vehicle_name,
                VehicleType.size AS vehicle_size,
                VehicleType.capacity AS vehicle_capacity,
                VehicleType.price AS purchase_price,
                ReservationHistory.date_reserved AS order_date,
                'Completed' AS status
            FROM ReservationHistory
            JOIN VehicleInventory ON VehicleInventory.id = ReservationHistory.vehicle_id
            JOIN VehicleType      ON VehicleType.id      = VehicleInventory.type_id
            WHERE ReservationHistory.user_id = %d
            ORDER BY ReservationHistory.date_reserved DESC
            """, userId);

        return query(sql);
    }
}
