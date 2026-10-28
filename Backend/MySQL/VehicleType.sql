CREATE TABLE VehicleType (
	`id` INT,
    `name` VARCHAR(100) NOT NULL,
    `description` TEXT NOT NULL,
    `size` INT NOT NULL,
    `price` FLOAT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (OwnerID, FolderPath),
    FOREIGN KEY (OwnerID) REFERENCES User (UserID)
);