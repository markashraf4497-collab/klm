
CREATE DATABASE IF NOT EXISTS care_clinic_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE care_clinic_db;

CREATE TABLE IF NOT EXISTS specialties (
    specialty_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon_class VARCHAR(50) DEFAULT 'tooth'
);

CREATE TABLE IF NOT EXISTS doctors (
    doctor_id INT AUTO_INCREMENT PRIMARY KEY,
    specialty_id INT NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    qualification VARCHAR(150) NOT NULL,
    consultation_fee DECIMAL(10, 2) DEFAULT 150.00,
    room_number VARCHAR(20) NOT NULL,
    available_days VARCHAR(100) DEFAULT 'Sat,Mon,Wed',
    FOREIGN KEY (specialty_id) REFERENCES specialties(specialty_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS appointments (
    appointment_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_name VARCHAR(100) NOT NULL,
    patient_phone VARCHAR(20) NOT NULL,
    patient_email VARCHAR(100),
    doctor_id INT NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    notes TEXT,
    status ENUM('pending', 'confirmed', 'cancelled') DEFAULT 'confirmed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id) ON DELETE CASCADE
);


INSERT INTO specialties (specialty_id, name, description, icon_class) VALUES
(1, 'Orthodontics & Dentofacial Orthopedics', 'Clear aligners, metal braces, and bite correction for teens and adults', 'smile'),
(2, 'Dental Implants & Oral Surgery', 'Immediate titanium implants, wisdom tooth extraction, and bone grafting', 'tooth'),
(3, 'Endodontics & Root Canal Treatment', 'Single-visit painless root canal therapy using dental microscopes', 'shield'),
(4, 'Cosmetic Dentistry & Teeth Whitening', 'Hollywood smile, porcelain veneers, scaling, and laser whitening', 'sparkles'),
(5, 'Pediatric Dentistry', 'Pain-free dental care for children, topical fluoride, and space maintainers', 'baby')
ON DUPLICATE KEY UPDATE name=VALUES(name);

INSERT INTO doctors (doctor_id, specialty_id, full_name, qualification, consultation_fee, room_number, available_days) VALUES
(1, 1, 'Dr. Ahmed El-Sherif', 'Consultant Orthodontist & Jaw Alignment', 250.00, 'Room 101 (Ortho)', 'Sat,Mon,Wed'),
(2, 1, 'Dr. Noha Abdel-Salam', 'Specialist Invisalign & Clear Aligners', 220.00, 'Room 102 (Ortho)', 'Sun,Tue,Thu'),
(3, 2, 'Dr. Sara Abdel-Moneim', 'Consultant Oral Surgeon & German Implants', 300.00, 'Room 201 (Implants)', 'Sun,Tue,Thu'),
(4, 2, 'Dr. Hazem El-Kady', 'Consultant Immediate Implants & Maxillofacial', 280.00, 'Room 202 (Implants)', 'Sat,Mon,Wed'),
(5, 3, 'Dr. Tarek Mahmoud', 'Specialist Microscopic Endodontics & Root Canal', 200.00, 'Room 301 (Endo)', 'Mon,Wed,Fri'),
(6, 3, 'Dr. Rania Farouk', 'Specialist Painless Root Canal Therapy', 190.00, 'Room 302 (Endo)', 'Sat,Sun,Tue'),
(7, 4, 'Dr. Mariam Khaled', 'Specialist Digital Smile Design & Hollywood Smile', 220.00, 'Room 401 (Aesthetic)', 'Sat,Sun,Tue'),
(8, 4, 'Dr. Karim Samy', 'Consultant Dental Veneers & Aesthetic Restorations', 240.00, 'Room 402 (Aesthetic)', 'Mon,Wed,Thu'),
(9, 5, 'Dr. Youssef Ibrahim', 'Specialist Pediatric Dentistry & Fluoride Care', 180.00, 'Room 501 (Pediatric)', 'Sat,Mon,Thu'),
(10, 5, 'Dr. Dina Salah', 'Consultant Pediatric Dental Behavior & Gentle Sedation', 190.00, 'Room 502 (Pediatric)', 'Sun,Tue,Wed')
ON DUPLICATE KEY UPDATE full_name=VALUES(full_name);
