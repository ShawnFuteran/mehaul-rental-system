-- this is for when clicking on a vehicle when browsing
-- client would send the server the vehicle type id
-- let vehicle_id = clientvars{VehicleType.id}
-- let sql_qry = "
SELECT
    VehicleType.id AS `id`,
    VehicleType.name AS `name`,
    VehicleType.description AS `description`,
    SELECT(COUNT(VehicleInventory.id) FROM VehicleInventory WHERE VehicleInventory.type_id=VehicleType.id AND VehicleInventory.status=1) AS `num_available`
    VehicleType.requirements AS `requirements`,
    VehicleType.size AS `size`,
    VehicleType.capacity AS `capacity`,
    VehicleType.price AS `price`,
    VehicleType.service_fee AS `service_fee`,
    VehicleType.maintenance_fee AS `maintenance_fee`,
FROM VehicleType
WHERE VehicleType.id=
-- "
-- sql_qry += vehicle_id

-- for the "reserve this vehicle tab", you want to make sure the client has access to a "lookup table" for reasons for moving/hauling
-- then you want to make an INSERT statement on the "confirm reservation button"
-- the client should send all the values
-- let sql_ins = "
INSERT INTO ReservationHistory (
    vehicle_id, -- grab a vehicle_id that is available that has the same type_id as the current type_id from the client
    user_id,
    date_reserved,
    pickup_date,
    return_date,
    rental_reason
) VALUES (
    -- available_vehicle_id, user.getuserid(), date.getdate(), clientvars.pickup_date, clientvars.return_date, clientvars.return_reason
)

-- these are all thats really needed for sprint 1