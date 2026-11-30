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