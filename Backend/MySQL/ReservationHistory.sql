CREATE TABLE ReservationHistory (
	`id` INT,
    `vehicle_id`INT NOT NULL,
    `user_id` INT NOT NULL,
    `date_reserved` DATETIME NOT NULL,
    `pickup_date` DATE NOT NULL,
    `return_date` DATE NOT NULL,
    `rental_reason` INT NOT NULL, -- this would be a lookup hardcoded on the server, 1=moving, 2=working, 3=gooning
    PRIMARY KEY (id),
    FOREIGN KEY (vehicle_id) REFERENCES VehicleInventory (id),
    FOREIGN KEY (user_id) REFERENCES User (id)
);