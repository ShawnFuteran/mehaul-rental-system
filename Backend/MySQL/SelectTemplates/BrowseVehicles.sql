-- let sql_qry = "
SELECT
    VehicleType.id AS `id`,
    VehicleType.name AS `name`,
    VehicleType.description AS `description`,
    SELECT(COUNT(VehicleInventory.id) FROM VehicleInventory WHERE VehicleInventory.type_id=VehicleType.id AND VehicleInventory.status=1) AS `num_available`
    VehicleType.price AS `price`,
    VehicleType.size AS `size`,
    VehicleType.capacity AS `capacity`
FROM VehicleType
-- "

-- also make to find the file location for the vehicle image that we hardcode to the website

-- here you would check for filters being sent to the server and append them to this base case
-- example filters: VehicleType=1, size = 8', pickup date=this would require a bunch of table joins so we can ignore this filter for the first sprint

-- ideally you would make the filters a hash or a table like

-- filters = {
--     type = 1 -- remember if a filter is "=any", then you shouldnt include it in the table
--     size = 8
-- }
-- if filters.length > 0 {
--     sql_qry += " WHERE"
-- }
-- for index,name,value in filters {
--     sql_qry += " VehicleType." + name + "=" + value
--     if index != filters.length {
--         sql_qry += " AND"      <--- you want to make sure you put ands in the where
--     }
-- }

-- in theory, after all this is said and done, you would get this:
WHERE VehicleType.type=1 AND VehicleType.size=8

-- then after you want orderby, which can just be by size
ORDER BY VehicleType.size ASC