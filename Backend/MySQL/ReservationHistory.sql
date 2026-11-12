CREATE TABLE ReservationHistory (
    `id` INT NOT NULL AUTO_INCREMENT,
    `vehicle_id` INT NOT NULL,
    `user_id` INT NOT NULL,
    `date_reserved` DATETIME NOT NULL,
    `pickup_date` DATE NOT NULL,
    `return_date` DATE NOT NULL,
    `rental_reason` INT NOT NULL, -- lookup hardcoded on the server, 1=moving, 2=working, 3=other
    PRIMARY KEY (id),
    FOREIGN KEY (vehicle_id) REFERENCES VehicleInventory (id),
    FOREIGN KEY (user_id) REFERENCES User (id),
    CHECK (return_date >= pickup_date)
);