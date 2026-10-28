CREATE TABLE VehicleInventory (
	`id` INT,
    `type_id`INT NOT NULL,
    `status` INT NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY (type_id) REFERENCES VehicleType (id)
);