USE MeHAULdb;
INSERT INTO User (first_name, last_name, email, password_hash, is_employee, registration_date, email_verified) VALUES
('Test', 'Customer', 'test.customer@mehaul.test', '$2a$10$D9Tts2NC7df32Wo4Yt3ys.cSus30v2exhOJWZz4zQ6NzR3LF0peiK', FALSE, CURDATE(), TRUE),
('Test', 'Staff',    'test.staff@mehaul.test',    '$2a$10$lI91sShjwH4vk8uBYKqsN.lW.PQMK6JQjGhR6DWXVXAcMVm.0yx6q', TRUE,  CURDATE(), TRUE);
