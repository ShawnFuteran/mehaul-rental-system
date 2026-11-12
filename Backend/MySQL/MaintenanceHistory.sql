CREATE TABLE MaintenanceHistory (
    `id` INT NOT NULL AUTO_INCREMENT,
    `vehicle_id` INT NOT NULL,
    `order_id` INT NOT NULL,
    `employee_id` INT NOT NULL, -- must be a User with is_employee = 1 (enforce in server code or a trigger)
    `maintenance_level` INT NOT NULL, -- lookup hardcoded in the server code, 1=check, 2=minor, 3=major...
    `est_complete_date` DATE NOT NULL,
    `report_md` TEXT NOT NULL, -- this needs to be a markdown editor, so the full report is a document stored here
    PRIMARY KEY (id),
    FOREIGN KEY (vehicle_id) REFERENCES VehicleInventory (id),
    FOREIGN KEY (order_id) REFERENCES ReservationHistory (id),
    FOREIGN KEY (employee_id) REFERENCES User (id)
);