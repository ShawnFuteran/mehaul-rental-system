package com.mehaul.demo.screens;

import java.util.*;
import org.springframework.stereotype.Component;
import com.mehaul.demo.core.ClientVars;
import com.mehaul.demo.core.Screen;

@Component("RentalHistory")
public class RentalHistory extends Screen {

    @Override
    public Object load(ClientVars vars) {
        Object userIdObj = vars.get("user_id");
        boolean isEmployee = Boolean.TRUE.equals(vars.get("is_employee"));

        if (isEmployee) {
            String sql = """
                SELECT
                    ReservationHistory.vehicle_id,
                    VehicleType.name AS vehicle_name,
                    User.first_name,
                    User.last_name,
                    ReservationHistory.pickup_date,
                    ReservationHistory.return_date
                FROM ReservationHistory
                JOIN VehicleInventory ON VehicleInventory.id = ReservationHistory.vehicle_id
                JOIN VehicleType      ON VehicleType.id      = VehicleInventory.type_id
                JOIN User             ON User.id             = ReservationHistory.user_id
                ORDER BY ReservationHistory.pickup_date DESC
                """;
            return query(sql);
        } else {
            int userId = Integer.parseInt(userIdObj.toString());
            String sql = String.format("""
                SELECT
                    ReservationHistory.vehicle_id,
                    VehicleType.name AS vehicle_name,
                    User.first_name,
                    User.last_name,
                    ReservationHistory.pickup_date,
                    ReservationHistory.return_date
                FROM ReservationHistory
                JOIN VehicleInventory ON VehicleInventory.id = ReservationHistory.vehicle_id
                JOIN VehicleType      ON VehicleType.id      = VehicleInventory.type_id
                JOIN User             ON User.id             = ReservationHistory.user_id
                WHERE ReservationHistory.user_id = %d
                ORDER BY ReservationHistory.pickup_date DESC
                """, userId);
            return query(sql);
        }
    }
}

