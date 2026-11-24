SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE MaintenanceHistory;
TRUNCATE TABLE ReservationHistory;
TRUNCATE TABLE VehicleInventory;
TRUNCATE TABLE Location;
TRUNCATE TABLE VehicleStatus;
TRUNCATE TABLE VehicleType;
SET FOREIGN_KEY_CHECKS = 1;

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