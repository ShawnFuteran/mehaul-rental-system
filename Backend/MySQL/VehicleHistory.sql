CREATE TABLE VehicleHistory (
	`id` INT,
    `vehicle_id`INT NOT NULL,
    `status` INT NOT NULL,
    `updated` DATE NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY (vehicle_id) REFERENCES VehicleInventory (id)
);