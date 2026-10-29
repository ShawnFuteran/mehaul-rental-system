CREATE TABLE VehicleType (
	`id` INT,
    `name` VARCHAR(100) NOT NULL,
    `description` TEXT NOT NULL,
    `size` INT NOT NULL, -- lookup hardcoded in server code, 1=small, 2=medium, 3=large, 4=extra large
    `capacity` TEXT NOT NULL,
    `requirements` TEXT NOT NULL, -- please refactor the vehicle details screen to allow more room for requirements and capacity details
    `price` FLOAT NOT NULL,
    `service_fee` FLOAT NOT NULL,
    `maintenance_fee` FLOAT NOT NULL,
    PRIMARY KEY (id)
);