package com.mehaul.demo.screens;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;

import com.mehaul.demo.Email;
import com.mehaul.demo.core.ClientVars;
import com.mehaul.demo.core.Screen;

@Component("RentalHistory")
public class RentalHistory extends Screen {

    @Autowired private Email mailer;

    //Queries the SQL server for the reservation data
    @Override
    public Object load(ClientVars vars) {
        Object userIdObj = vars.get("user_id");
        boolean isEmployee = Boolean.TRUE.equals(vars.get("is_employee"));

        // If the account is an employee, it gets ALL the reservation data, otherwise its only the reservation data of the specific user
        if (isEmployee) {
            String sql = """
                SELECT
                    ReservationHistory.id AS reservation_id,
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
                    ReservationHistory.id AS reservation_id,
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

    // Queries the SQL server to delete a section of data
    @Override
    public Object delete(ClientVars vars){

        // Gets the user_id and reservation_id and checks if they are valid (not null)
        Integer reservation_id = vars.getInt("reservation_id");
        Integer user_id = vars.getInt("user_id");
        if(reservation_id == null) throw badRequest("Missing reservation");
        if(user_id == null) throw badRequest("Please log in again");

        Map<String, Object> r = queryOne("""
            SELECT ReservationHistory.user_id, ReservationHistory.pickup_date, ReservationHistory.return_date,
                   User.email, User.first_name, VehicleType.name AS vehicle_name
            FROM ReservationHistory
            JOIN User             ON User.id             = ReservationHistory.user_id
            JOIN VehicleInventory ON VehicleInventory.id = ReservationHistory.vehicle_id
            JOIN VehicleType      ON VehicleType.id      = VehicleInventory.type_id
            WHERE ReservationHistory.id = ?
            """, reservation_id);
        
        if(r == null || ((Number) r.get("user_id")).intValue() != user_id){
            throw badRequest("Reservation not found");
        }

        String pickup = String.valueOf(r.get("pickup_date"));
        String ret = String.valueOf(r.get("return_date"));
        if(pickup.compareTo(java.time.LocalDate.now().toString()) < 0){
            throw badRequest("This rental has already started and can't be cancelled");
        }

        try{
            // Deletes the reservation for the id
            deleteRow("ReservationHistory", reservation_id);
        } catch (DataIntegrityViolationException e){
            throw badRequest("This reservation has maintenance records and can't be cancelled online");
        }

        // Emails the user telling them that their reservation was successfully cancelled
        mailer.send(Email.Type.CANCELLATION, (String) r.get("email"), Map.of(
            "name", (String) r.get("first_name"),
            "id", String.valueOf(reservation_id),
            "vehicle", (String) r.get("vehicle_name"),
            "pickup", pickup,
            "return", ret
        ));

        return Map.of("cancelled", reservation_id);
    }
}

