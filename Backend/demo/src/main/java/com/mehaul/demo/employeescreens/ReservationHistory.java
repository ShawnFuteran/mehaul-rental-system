package com.mehaul.demo.employeescreens;

import java.util.*;
import org.springframework.stereotype.Component;
import com.mehaul.demo.core.ClientVars;
import com.mehaul.demo.core.Screen;

@Component("ReservationHistory")
public class ReservationHistory extends Screen {

    @Override
    public Object select(ClientVars vars) {
        String sql = """
            SELECT
                ReservationHistory.id,
                ReservationHistory.vehicle_id,
                ReservationHistory.user_id,
                ReservationHistory.date_reserved,
                ReservationHistory.pickup_date,
                ReservationHistory.return_date,
                ReservationHistory.rental_reason
            FROM ReservationHistory
            ORDER BY ReservationHistory.date_reserved DESC
            """;

        List<Map<String, Object>> rows = query(sql);

        return rows;
    }
}
