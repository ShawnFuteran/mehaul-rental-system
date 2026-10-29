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