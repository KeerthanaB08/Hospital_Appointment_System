
import express from "express";
import cors from "cors";
import db from "./db.js";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load Gmail credentials from backend/.env
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();

app.use(cors());
app.use(express.json());

// Gmail configuration
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Send email helper
async function sendPatientEmail(to, subject, message) {
    if (!to) {
        console.log("Patient email address not available.");
        return false;
    }

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.log("Gmail credentials are missing in .env");
        return false;
    }

    try {
        await transporter.sendMail({
            from: `"MediCare+ Hospital" <${process.env.EMAIL_USER}>`,
            to: to,
            subject: subject,
            text: message
        });

        console.log("Email sent successfully to:", to);
        return true;

    } catch (error) {
        console.error("Email sending failed:", error.message);
        return false;
    }
}

// Test Gmail connection
transporter.verify((error) => {
    if (error) {
        console.log("Gmail connection failed:", error.message);
    } else {
        console.log("Gmail Email Service Ready!");
    }
});

// Test backend
app.get("/", (req, res) => {
    res.send("Hospital Management Backend Running Successfully!");
});

// Test MySQL connection
app.get("/test-db", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT 1 AS result");

        res.json({
            message: "MySQL Connected Successfully!",
            result: rows[0].result
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Database Connection Failed"
        });
    }
});

// 1. Get all appointments
app.get("/api/appointments", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                id,
                patient_name AS patientName,
                mobile AS phone,
                email,
                doctor_name AS doctor,
                department,
                DATE_FORMAT(appointment_date, '%Y-%m-%d') AS date,
                appointment_time AS time,
                reason,
                status,
                notification_message AS notification
            FROM appointments
            ORDER BY id DESC
        `);

        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to fetch appointments"
        });
    }
});

// 2. Book a new appointment
app.post("/api/appointments", async (req, res) => {
    try {
        const {
            patientName,
            phone,
            email,
            doctor,
            department,
            date,
            reason
        } = req.body;

        if (!patientName || !phone || !doctor || !date) {
            return res.status(400).json({
                message: "Please provide patient name, phone, doctor and date."
            });
        }

        const [result] = await db.query(
            `INSERT INTO appointments
            (patient_name, mobile, email, doctor_name, department,
             appointment_date, reason, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')`,
            [
                patientName,
                phone,
                email || null,
                doctor,
                department || null,
                date,
                reason || null
            ]
        );

        const emailSent = await sendPatientEmail(
            email,
            "Appointment Booking Successful - MediCare+",
            `Dear ${patientName},

Your appointment has been booked successfully.

Doctor: ${doctor}
Department: ${department || "Not specified"}
Appointment Date: ${date}
Status: Pending

Thank you for choosing MediCare+ Hospital.

Regards,
MediCare+ Hospital`
        );

        res.status(201).json({
            message: "Appointment booked successfully!",
            appointmentId: result.insertId,
            emailSent
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to book appointment"
        });
    }
});

// 3. Update appointment status and send confirmation email
app.patch("/api/appointments/:id/status", async (req, res) => {
    try {
        const { status } = req.body;
        const allowedStatuses = ["Pending", "Confirmed", "Completed", "Cancelled"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid status"
            });
        }

        const [appointments] = await db.query(
            `SELECT patient_name, email, doctor_name,
                    department, appointment_date
             FROM appointments WHERE id = ?`,
            [req.params.id]
        );

        if (appointments.length === 0) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        const appointment = appointments[0];

        await db.query(
            "UPDATE appointments SET status = ? WHERE id = ?",
            [status, req.params.id]
        );

        let emailSent = false;

        if (status === "Confirmed") {
            emailSent = await sendPatientEmail(
                appointment.email,
                "Appointment Confirmed - MediCare+",
                `Dear ${appointment.patient_name},

Your appointment has been confirmed successfully!

Doctor: ${appointment.doctor_name}
Department: ${appointment.department || "Not specified"}
Appointment Date: ${appointment.appointment_date}
Status: Confirmed

Thank you for choosing MediCare+ Hospital.

Regards,
MediCare+ Hospital`
            );
        }

        res.json({
            message: "Appointment status updated successfully!",
            emailSent
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to update status"
        });
    }
});


// 4. Reschedule appointment
app.patch("/api/appointments/:id/reschedule", async (req, res) => {
    try {
        const { date, reason } = req.body;

        if (!date) {
            return res.status(400).json({
                message: "New date is required"
            });
        }

        const [appointments] = await db.query(
            `SELECT patient_name, email, doctor_name
             FROM appointments WHERE id = ?`,
            [req.params.id]
        );

        if (appointments.length === 0) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        const appointment = appointments[0];

        const notificationMessage =
            `Your appointment has been rescheduled to ${date}. Reason: ${reason || "Not specified"}`;

        await db.query(
            `UPDATE appointments
             SET appointment_date = ?,
                 status = 'Pending',
                 notification_message = ?
             WHERE id = ?`,
            [date, notificationMessage, req.params.id]
        );

        const emailSent = await sendPatientEmail(
            appointment.email,
            "Appointment Rescheduled - MediCare+",
            `Dear ${appointment.patient_name},

Your hospital appointment has been rescheduled.

Doctor: ${appointment.doctor_name}
New Appointment Date: ${date}
Reason: ${reason || "Not specified"}

Please check your updated appointment details.

Regards,
MediCare+ Hospital`
        );

        res.json({
            message: "Appointment rescheduled successfully!",
            emailSent
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to reschedule appointment"
        });
    }
});

// 5. Delete cancelled appointment
app.delete("/api/appointments/:id", async (req, res) => {
    try {
        const [appointments] = await db.query(
            `SELECT patient_name, email, doctor_name, appointment_date
             FROM appointments WHERE id = ?`,
            [req.params.id]
        );

        if (appointments.length === 0) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        const appointment = appointments[0];

        const [result] = await db.query(
            "DELETE FROM appointments WHERE id = ?",
            [req.params.id]
        );

        const emailSent = await sendPatientEmail(
            appointment.email,
            "Appointment Cancelled - MediCare+",
            `Dear ${appointment.patient_name},

Your hospital appointment has been cancelled successfully.

Doctor: ${appointment.doctor_name}
Appointment Date: ${appointment.appointment_date}

If you need another appointment, please visit MediCare+ Hospital.

Regards,
MediCare+ Hospital`
        );

        res.json({
            message: "Appointment deleted successfully!",
            emailSent
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to delete appointment"
        });
    }
});

const PORT = 5000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
})
