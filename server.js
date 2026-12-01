const express = require('express');
const fs = require('fs');
const path = require('path');
const db = require('./config/db');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

function logBooking(text) {
    const logPath = path.join(__dirname, 'logs', 'bookings.log');
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    fs.appendFile(logPath, `[${new Date().toISOString()}] ${text}\n`, (err) => {
        if (err) console.error(err);
    });
}

app.get('/api/specialties', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM specialties');
        res.json({ success: true, count: rows.length, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

app.get('/api/doctors', async (req, res) => {
    try {
        const specialtyId = req.query.specialty_id;
        let sql = 'SELECT * FROM doctors';
        let params = [];

        if (specialtyId) {
            sql += ' WHERE specialty_id = ?';
            params.push(specialtyId);
        }

        const [rows] = await db.query(sql, params);
        res.json({ success: true, count: rows.length, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

app.post('/api/appointments', async (req, res) => {
    try {
        const {
            patient_name,
            patient_phone,
            patient_email,
            specialty_id,
            doctor_id,
            appointment_date,
            appointment_time,
            notes
        } = req.body;

        if (!patient_name || !patient_phone || !specialty_id || !doctor_id ||
            !appointment_date || !appointment_time) {
            return res.status(400).json({
                success: false,
                error: 'Please complete all required booking fields.'
            });
        }

        if (!/^[A-Za-z\u0600-\u06FF\s'-]{3,}$/.test(patient_name.trim())) {
            return res.status(400).json({ success: false, error: 'Please enter a valid patient name.' });
        }

        if (!/^01[0125][0-9]{8}$/.test(patient_phone.trim())) {
            return res.status(400).json({ success: false, error: 'Please enter a valid Egyptian mobile number.' });
        }

        if (patient_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patient_email)) {
            return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(appointment_date)) {
            return res.status(400).json({ success: false, error: 'Please choose a valid appointment date.' });
        }

        const chosenDate = new Date(appointment_date + 'T12:00:00');
        if (Number.isNaN(chosenDate.getTime()) ||
            chosenDate.toISOString().slice(0, 10) !== appointment_date) {
            return res.status(400).json({ success: false, error: 'Please choose a valid appointment date.' });
        }

        const today = new Date();
        const todayText = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, '0'),
            String(today.getDate()).padStart(2, '0')
        ].join('-');

        if (appointment_date < todayText) {
            return res.status(400).json({ success: false, error: 'Appointment date cannot be in the past.' });
        }

        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(appointment_time)) {
            return res.status(400).json({ success: false, error: 'Please choose a valid appointment time.' });
        }

        if (appointment_date === todayText) {
            const currentMinutes = today.getHours() * 60 + today.getMinutes();
            const parts = appointment_time.split(':');
            const selectedMinutes = Number(parts[0]) * 60 + Number(parts[1]);

            if (selectedMinutes <= currentMinutes) {
                return res.status(400).json({ success: false, error: 'Please choose a future time.' });
            }
        }

        const [doctors] = await db.query('SELECT * FROM doctors');
        const doctor = doctors.find(item => Number(item.doctor_id) === Number(doctor_id));

        if (!doctor || Number(doctor.specialty_id) !== Number(specialty_id)) {
            return res.status(400).json({
                success: false,
                error: 'The selected dentist does not match this department.'
            });
        }

        const appointmentDay = new Date(appointment_date + 'T12:00:00').getDay();
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const dayName = dayNames[appointmentDay];
        const availableDays = (doctor.available_days || '').split(',').map(day => day.trim());

        if (!availableDays.includes(dayName)) {
            return res.status(400).json({
                success: false,
                error: 'This dentist is not available on the selected day. Please choose another date.'
            });
        }

        const timeParts = appointment_time.split(':');
        const selectedMinutes = Number(timeParts[0]) * 60 + Number(timeParts[1]);
        const openingTime = appointmentDay === 5 ? 14 * 60 : 10 * 60;
        const closingTime = appointmentDay === 5 ? 21 * 60 : 22 * 60;

        if (selectedMinutes < openingTime || selectedMinutes >= closingTime) {
            return res.status(400).json({
                success: false,
                error: appointmentDay === 5
                    ? 'Friday appointments are available from 2 PM to 9 PM.'
                    : 'Appointments are available from 10 AM to 10 PM.'
            });
        }

        const [sameDayBookings] = await db.query(
            'SELECT * FROM appointments WHERE doctor_id = ? AND appointment_date = ?',
            [doctor_id, appointment_date]
        );

        const booked = sameDayBookings.some(item => {
            const savedDate = item.appointment_date instanceof Date
                ? [
                    item.appointment_date.getFullYear(),
                    String(item.appointment_date.getMonth() + 1).padStart(2, '0'),
                    String(item.appointment_date.getDate()).padStart(2, '0')
                  ].join('-')
                : String(item.appointment_date).slice(0, 10);
            const savedTime = String(item.appointment_time).slice(0, 5);

            return Number(item.doctor_id) === Number(doctor_id) &&
                   savedDate === appointment_date &&
                   savedTime === appointment_time &&
                   item.status !== 'cancelled';
        });

        if (booked) {
            return res.status(409).json({
                success: false,
                error: 'This time is already booked with this dentist. Please choose another time.'
            });
        }

        const sql = `
            INSERT INTO appointments
            (patient_name, patient_phone, patient_email, doctor_id, appointment_date, appointment_time, notes, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'confirmed')
        `;

        const [result] = await db.query(sql, [
            patient_name.trim(),
            patient_phone.trim(),
            patient_email || '',
            doctor_id,
            appointment_date,
            appointment_time,
            notes || ''
        ]);

        logBooking(`NEW_BOOKING | ID: #${result.insertId} | Patient: ${patient_name} | Phone: ${patient_phone} | Date: ${appointment_date} ${appointment_time}`);

        res.status(201).json({
            success: true,
            message: 'Dental appointment booked successfully.',
            appointment_id: result.insertId
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            success: false,
            error: 'Something went wrong while saving the booking.'
        });
    }
});

app.get('/api/appointments', async (req, res) => {
    try {
        const sql = `
            SELECT appointments.*,
                   doctors.full_name AS doctor_name,
                   doctors.room_number,
                   specialties.name AS specialty_name
            FROM appointments
            LEFT JOIN doctors ON appointments.doctor_id = doctors.doctor_id
            LEFT JOIN specialties ON doctors.specialty_id = specialties.specialty_id
            ORDER BY appointments.appointment_id DESC
        `;

        const [rows] = await db.query(sql);
        res.json({ success: true, count: rows.length, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

app.delete('/api/appointments/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const [result] = await db.query('DELETE FROM appointments WHERE appointment_id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, error: 'Appointment not found.' });
        }

        logBooking(`CANCEL_BOOKING | ID: #${id}`);
        res.json({ success: true, message: `Appointment #${id} cancelled successfully.` });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

app.post('/api/contact', (req, res) => {
    const { name, email, phone, message } = req.body;

    if (!name || !email || !message) {
        return res.status(400).json({ success: false, error: 'Please complete the required fields.' });
    }

    logBooking(`CONTACT_MESSAGE | From: ${name} (${email}, ${phone || 'N/A'}) | Message: ${message.substring(0, 50)}`);
    res.json({ success: true, message: `Thank you ${name}, your message has been received successfully.` });
});

app.listen(PORT, () => {
    console.log(`CareDental Server is running on port ${PORT}!`);
});
