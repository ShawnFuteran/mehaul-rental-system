CREATE TABLE VehicleInventory (
    `id` INT NOT NULL AUTO_INCREMENT,
    `type_id` INT NOT NULL,
    `status` INT NOT NULL,
    `loc_id` INT NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY (type_id) REFERENCES VehicleType (id),
    FOREIGN KEY (status) REFERENCES VehicleStatus (id),
    FOREIGN KEY (loc_id) REFERENCES Location (id)
);