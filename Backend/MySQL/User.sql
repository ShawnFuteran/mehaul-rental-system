CREATE TABLE User (
	`id` INT,
    `first_name` VARCHAR(100) NOT NULL,
    `last_name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(100) UNIQUE NOT NULL,
    `password_hash` VARCHAR(100) NOT NULL,
    `is_employee` TINYINT(3) NOT NULL,
    `registration_date` DATE NOT NULL
    PRIMARY KEY (id),
    CHECK (Email LIKE '%_@_%._%')
);