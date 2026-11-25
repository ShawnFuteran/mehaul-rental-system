-- This file might be out of date, make sure it is up to date with all the sql reference files before copy pasting this file, and pull from the database as well

CREATE DATABASE IF NOT EXISTS MeHAULdb;

USE MeHAULdb;

DROP TABLE IF EXISTS MaintenanceHistory;
DROP TABLE IF EXISTS ReservationHistory;
DROP TABLE IF EXISTS User;
DROP TABLE IF EXISTS VehicleInventory;
DROP TABLE IF EXISTS Location;
DROP TABLE IF EXISTS VehicleStatus;
DROP TABLE IF EXISTS VehicleType;

CREATE TABLE VehicleType (
    `id` INT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `description` TEXT NOT NULL,
    `size` INT NOT NULL, -- lookup hardcoded in server code, 1=small, 2=medium, 3=large, 4=extra large
    `capacity` TEXT NOT NULL,
    `requirements` TEXT NOT NULL, -- please refactor the vehicle details screen to allow more room for requirements and capacity details
    `price` DECIMAL(10,2) NOT NULL,
    `service_fee` DECIMAL(10,2) NOT NULL,
    `maintenance_fee` DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (id),
    CHECK (size BETWEEN 1 AND 4)
);

CREATE TABLE VehicleStatus (
    `id` INT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(50) NOT NULL,
    PRIMARY KEY (id)
);

CREATE TABLE Location (
    `id` INT NOT NULL AUTO_INCREMENT,
    `simple_name` VARCHAR(100) NOT NULL,
    `address_1` VARCHAR(100) NOT NULL,
    `address_2` VARCHAR(100) NOT NULL,
    `city` VARCHAR(100) NOT NULL,
    `state` VARCHAR(100) NOT NULL,
    `country` VARCHAR(100) NOT NULL,
    PRIMARY KEY (id)
);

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

CREATE TABLE User (
    `id` INT NOT NULL AUTO_INCREMENT,
    `first_name` VARCHAR(100) NOT NULL,
    `last_name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(100) UNIQUE NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `is_employee` BOOLEAN NOT NULL DEFAULT FALSE,
    `registration_date` DATE NOT NULL,
    `email_verified` BOOLEAN NOT NULL DEFAULT FALSE,
    `verification_token` VARCHAR(64) NULL,
    `verification_expires` DATETIME NULL,
    PRIMARY KEY (id),
    CHECK (email LIKE '%_@_%._%')
);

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

-- Seed data: parent tables first so foreign keys resolve

INSERT INTO VehicleType (name, description, size, capacity, requirements, price, service_fee, maintenance_fee) VALUES
    ('Box Trailer', 'Reliable solid trailer with good space', 1, '2x10x8', 'Driver''s License - Hitch', 79.99, 3.99, 8.99),
    ('Pickup Truck', 'Easier to drive, good for small jobs', 1, '2x10x8', 'Driver''s License', 99.99, 5.99, 12.99),
    ('Van', 'Solid van, good for cargo and shipping', 2, '2x10x8', 'Driver''s License', 109.99, 6.99, 14.99),
    ('Box Truck 10''', 'Fits 1-2 Bedrooms', 2, '2x10x10', 'Driver''s License', 139.99, 9.99, 17.99),
    ('Box Truck 15''', 'Fits 2-3 Bedrooms', 3, '2x10x15', 'Driver''s License', 159.99, 12.99, 20.99),
    ('Box Truck 20''', 'Fits 3-4 Bedrooms', 4, '2x10x20', 'Truck License', 199.99, 15.99, 25.99);

INSERT INTO VehicleStatus (name) VALUES
    ('Available'),
    ('Unavailable'),
    ('Under Maintenance');

INSERT INTO Location (simple_name, address_1, address_2, city, state, country) VALUES
    ('Waterloo North', '607 University Ave.', '', 'Waterloo', 'Ontario', 'Canada'),
    ('Waterloo South', '34 Rule St.', '', 'Waterloo', 'Ontario', 'Canada');

INSERT INTO VehicleInventory (type_id, status, loc_id) VALUES
    (1, 1, 1), -- 2 trailers
    (1, 1, 2),
    (2, 1, 1), -- 3 pickup trucks
    (2, 1, 1),
    (2, 1, 2),
    (3, 1, 1), -- 2 vans
    (3, 1, 2),
    (4, 1, 1), -- 3 10' box trucks
    (4, 1, 2),
    (4, 1, 2),
    (5, 1, 1), -- 2 15' box trucks
    (5, 1, 1),
    (6, 1, 2); -- 1 20' box truck