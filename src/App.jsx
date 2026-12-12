
import { useEffect, useState } from "react";
import "./App.css";

const doctors = [
  {
    name: "Dr. Sarah Johnson",
    specialty: "Cardiologist",
    department: "Cardiology",
    image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=600",
  },
  {
    name: "Dr. Michael Smith",
    specialty: "Neurologist",
    department: "Neurology",
    image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=600",
  },
  {
    name: "Dr. Emily Wilson",
    specialty: "Orthopedic",
    department: "Orthopedics",
    image: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=600",
  },
];

const departments = [
  { icon: "❤️", name: "Cardiology", description: "Expert heart care and treatment." },
  { icon: "🧠", name: "Neurology", description: "Advanced brain and nerve care." },
  { icon: "🦴", name: "Orthopedics", description: "Bone, joint and muscle treatment." },
  { icon: "🦷", name: "Dental Care", description: "Complete dental health services." },
];

function App() {
  const [appointments, setAppointments] = useState([]);
  const [view, setView] = useState("home");
  const [message, setMessage] = useState("");

  const today = new Date().toLocaleDateString("en-CA");
  const API_URL = "http://localhost:5000/api/appointments";

  // Load appointments from MySQL
  const loadAppointments = async () => {
    try {
      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Could not load appointments");
      }

      const data = await response.json();
      setAppointments(data);
    } catch (error) {
      console.error("Load appointments error:", error);
      setMessage("Unable to connect to the hospital server. Please try again.");
    }
  };

  useEffect(() => {
    loadAppointments();
  }, []);

  // Book appointment
  const handleBooking = async (e) => {
    e.preventDefault();

    const data = new FormData(e.target);

    const appointment = {
      patientName: data.get("patientName"),
      phone: data.get("phone"),
      email: data.get("email"),
      department: data.get("department"),
      doctor: data.get("doctor"),
      date: data.get("date"),
    };

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(appointment),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Appointment booking failed");
      }

      await loadAppointments();

      setMessage("Your appointment has been booked successfully!");
      e.target.reset();

      setTimeout(() => setMessage(""), 4000);
    } catch (error) {
      console.error("Booking error:", error);
      setMessage(error.message || "Unable to book appointment. Please try again.");
    }
  };

  // Update appointment status
  const updateStatus = async (id, status) => {
    try {
      const response = await fetch(`${API_URL}/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Status update failed");
      }

      await loadAppointments();
    } catch (error) {
      console.error("Status update error:", error);
      alert(error.message || "Unable to update appointment status.");
    }
  };

  // Reschedule appointment
  const rescheduleAppointment = async (e, appointment) => {
    e.preventDefault();

    const data = new FormData(e.target);
    const newDate = data.get("newDate");
    const reason = data.get("reason");

    if (newDate === appointment.date) {
      alert("Please select a different date.");
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/${appointment.id}/reschedule`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            date: newDate,
            reason,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Rescheduling failed");
      }

      await loadAppointments();

      alert("Appointment updated. Patient notification is available.");
      e.target.reset();
    } catch (error) {
      console.error("Reschedule error:", error);
      alert(error.message || "Unable to reschedule appointment.");
    }
  };

  // Cancel appointment
  const cancelAppointment = async (id) => {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Cancellation failed");
      }

      await loadAppointments();
    } catch (error) {
      console.error("Cancel appointment error:", error);
      alert(error.message || "Unable to cancel appointment.");
    }
  };

  const scrollTo = (id) => {
    setView("home");

    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: "smooth",
      });
    }, 100);
  };

  return (
    <div className="app">

      {/* NAVBAR */}
      <header className="navbar">
        <a className="logo" href="#home" onClick={() => setView("home")}>
          <span>✚</span> MediCare+
        </a>

        <nav className="nav-links">
          <button onClick={() => scrollTo("home")}>Home</button>
          <button onClick={() => scrollTo("about")}>About</button>
          <button onClick={() => scrollTo("departments")}>Departments</button>
          <button onClick={() => scrollTo("doctors")}>Doctors</button>
          <button onClick={() => scrollTo("appointment")}>Book Appointment</button>

          <button className="nav-button" onClick={() => setView("patient")}>
            My Appointments
          </button>

          <button className="doctor-nav-button" onClick={() => setView("doctor")}>
            Doctor Dashboard
          </button>
        </nav>
      </header>

      {/* PATIENT APPOINTMENTS */}
      {view === "patient" && (
        <section className="dashboard-page">
          <div className="section-heading">
            <span>YOUR BOOKINGS</span>
            <h2>My Appointments</h2>
            <p>View and manage your hospital appointments.</p>
          </div>

          {appointments.length === 0 ? (
            <div className="empty-box">
              <div className="empty-icon">📅</div>
              <h3>No Appointments Yet</h3>
              <p>Your booked appointments will appear here.</p>

              <button
                className="primary-button"
                onClick={() => scrollTo("appointment")}
              >
                Book Now
              </button>
            </div>
          ) : (
            <div className="appointment-list">
              {appointments.map((a) => (
                <div className="appointment-card" key={a.id}>
                  <div className="appointment-top">
                    <h3>{a.patientName}</h3>

                    <span className={`status ${a.status.toLowerCase()}`}>
                      {a.status}
                    </span>
                  </div>

                  <div className="appointment-details">
                    <p><strong>Phone:</strong> {a.phone}</p>
                    <p><strong>Email:</strong> {a.email}</p>
                    <p><strong>Department:</strong> {a.department}</p>
                    <p><strong>Doctor:</strong> {a.doctor}</p>
                    <p><strong>Appointment Date:</strong> {a.date}</p>
                  </div>

                  {a.notification && (
                    <div className="patient-notification">
                      <h4>📩 Message from Hospital</h4>
                      <p>{a.notification}</p>
                    </div>
                  )}

                  <button
                    className="cancel-button"
                    onClick={() => cancelAppointment(a.id)}
                  >
                    Cancel Appointment
                  </button>
                </div>
              ))}
            </div>
          )}

          <button className="back-button" onClick={() => setView("home")}>
            ← Back to Home
          </button>
        </section>
      )}

      {/* DOCTOR DASHBOARD */}
      {view === "doctor" && (
        <section className="dashboard-page">
          <div className="section-heading">
            <span>HOSPITAL MANAGEMENT</span>
            <h2>Doctor Dashboard</h2>
            <p>Manage patient appointments and notifications.</p>
          </div>

          <div className="dashboard-summary">
            <div className="summary-card">
              <h3>{appointments.length}</h3>
              <p>Total Appointments</p>
            </div>

            <div className="summary-card">
              <h3>
                {appointments.filter((a) => a.status === "Pending").length}
              </h3>
              <p>Pending</p>
            </div>

            <div className="summary-card">
              <h3>
                {appointments.filter((a) => a.status === "Completed").length}
              </h3>
              <p>Completed</p>
            </div>
          </div>

          {appointments.length === 0 ? (
            <div className="empty-box">
              <h3>No Patient Appointments</h3>
              <p>New bookings will appear here.</p>
            </div>
          ) : (
            <div className="appointment-list">
              {appointments.map((a) => (
                <div className="appointment-card" key={a.id}>
                  <div className="appointment-top">
                    <h3>{a.patientName}</h3>

                    <span className={`status ${a.status.toLowerCase()}`}>
                      {a.status}
                    </span>
                  </div>

                  <div className="appointment-details">
                    <p><strong>Phone:</strong> {a.phone}</p>
                    <p><strong>Email:</strong> {a.email}</p>
                    <p><strong>Department:</strong> {a.department}</p>
                    <p><strong>Doctor:</strong> {a.doctor}</p>
                    <p><strong>Current Date:</strong> {a.date}</p>
                  </div>

                  <div className="doctor-controls">
                    <label>Appointment Status</label>
                    <select
                        value={a.status}
                        onChange={(e) => updateStatus(a.id, e.target.value)}
                    >
                        <option value="Pending">Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Completed">Completed</option>
                    </select>

                    <form
                      className="reschedule-form"
                      onSubmit={(e) => rescheduleAppointment(e, a)}
                    >
                      <h4>Reschedule Appointment</h4>

                      <label>New Appointment Date</label>

                      <input
                        type="date"
                        name="newDate"
                        min={today}
                        defaultValue={a.date}
                        required
                      />

                      <label>Reason for Rescheduling</label>

                      <select name="reason" defaultValue="" required>
                        <option value="" disabled>
                          Select reason
                        </option>

                        <option value="The doctor is performing emergency surgery">
                          Doctor is performing emergency surgery
                        </option>

                        <option value="The doctor has a medical emergency">
                          Doctor has a medical emergency
                        </option>

                        <option value="The doctor is unavailable on the scheduled date">
                          Doctor is unavailable
                        </option>

                        <option value="Hospital maintenance is scheduled">
                          Hospital maintenance
                        </option>
                      </select>

                      <button className="submit-button" type="submit">
                        Update Date & Notify Patient
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button className="back-button" onClick={() => setView("home")}>
            ← Back to Home
          </button>
        </section>
      )}

      {/* HOME PAGE */}
      {view === "home" && (
        <>
          {/* HERO */}
          <section className="hero" id="home">
            <div className="hero-content">
              <span className="hero-tag">WELCOME TO MEDICARE+</span>

              <h1>
                Your Health Is Our <span>Priority</span>
              </h1>

              <p>
                Providing trusted healthcare with experienced doctors,
                advanced technology and compassionate care.
              </p>

              <div className="hero-buttons">
                <button
                  className="primary-button"
                  onClick={() => scrollTo("appointment")}
                >
                  Book Appointment →
                </button>

                <button
                  className="secondary-button"
                  onClick={() => scrollTo("about")}
                >
                  Learn More
                </button>
              </div>

              <div className="hero-stats">
                <div>
                  <h3>15+</h3>
                  <p>Years Experience</p>
                </div>

                <div>
                  <h3>50+</h3>
                  <p>Expert Doctors</p>
                </div>

                <div>
                  <h3>10K+</h3>
                  <p>Happy Patients</p>
                </div>
              </div>
            </div>

            <div className="hero-image">
              <img
                src="https://images.unsplash.com/photo-1626315869436-d6781ba69d6e?w=1000"
                alt="Hospital healthcare"
              />

              <div className="floating-card">
                <span>✚</span>

                <div>
                  <strong>24/7 Emergency</strong>
                  <p>Always here for you</p>
                </div>
              </div>
            </div>
          </section>

          {/* ABOUT */}
          <section className="about section" id="about">
            <div className="about-image">
              <img
                src="https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=900"
                alt="Modern hospital"
              />
            </div>

            <div className="about-content">
              <span className="section-label">ABOUT OUR HOSPITAL</span>

              <h2>We Care About Your Health</h2>

              <p>
                MediCare+ is committed to providing quality healthcare
                services with modern medical facilities and experienced
                healthcare professionals.
              </p>

              <p>
                Our goal is to make every patient feel safe, comfortable
                and cared for throughout their treatment.
              </p>

              <div className="about-points">
                <p>✓ Experienced Medical Professionals</p>
                <p>✓ Modern Medical Equipment</p>
                <p>✓ Patient-Friendly Environment</p>
              </div>
            </div>
          </section>

          {/* DEPARTMENTS */}
          <section className="departments section" id="departments">
            <div className="section-heading">
              <span>OUR SERVICES</span>
              <h2>Medical Departments</h2>
              <p>We provide specialized healthcare for every patient.</p>
            </div>

            <div className="department-grid">
              {departments.map((d) => (
                <div className="department-card" key={d.name}>
                  <div className="department-icon">{d.icon}</div>
                  <h3>{d.name}</h3>
                  <p>{d.description}</p>

                  <button onClick={() => scrollTo("appointment")}>
                    Book a Visit →
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* DOCTORS */}
          <section className="doctors section" id="doctors">
            <div className="section-heading">
              <span>OUR MEDICAL TEAM</span>
              <h2>Meet Our Expert Doctors</h2>
              <p>Our experienced doctors are ready to care for you.</p>
            </div>

            <div className="doctor-grid">
              {doctors.map((d) => (
                <div className="doctor-card" key={d.name}>
                  <img src={d.image} alt={d.name} />

                  <div className="doctor-info">
                    <h3>{d.name}</h3>
                    <p>{d.specialty}</p>

                    <button onClick={() => scrollTo("appointment")}>
                      Book Appointment
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* BOOK APPOINTMENT */}
          <section className="appointment-section section" id="appointment">
            <div className="appointment-intro">
              <span className="section-label">ONLINE APPOINTMENT</span>

              <h2>Book Your Appointment</h2>

              <p>
                Schedule your visit with our expert doctors.
                Fill in the details and book your appointment easily.
              </p>

              <div className="contact-info">
                <p>📞 +91 98765 43210</p>
                <p>✉️ medicare@example.com</p>
                <p>📍 Chennai, Tamil Nadu</p>
              </div>
            </div>

            <form className="appointment-form" onSubmit={handleBooking}>
              <h3>Appointment Details</h3>

              {message && (
                <div className="success-message">{message}</div>
              )}

              <div className="form-grid">
                <div className="form-field">
                  <label>Patient Name</label>

                  <input
                    name="patientName"
                    placeholder="Enter your full name"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Phone Number</label>

                  <input
                    name="phone"
                    type="tel"
                    placeholder="10-digit phone number"
                    pattern="[0-9]{10}"
                    required
                  />
                </div>

                <div className="form-field full-width">
                  <label>Email Address</label>

                  <input
                    name="email"
                    type="email"
                    placeholder="Enter your email"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Department</label>

                  <select name="department" defaultValue="" required>
                    <option value="" disabled>
                      Select Department
                    </option>

                    {departments.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label>Select Doctor</label>

                  <select name="doctor" defaultValue="" required>
                    <option value="" disabled>
                      Select Doctor
                    </option>

                    {doctors.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field full-width">
                  <label>Appointment Date</label>

                  <input
                    name="date"
                    type="date"
                    min={today}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="submit-button">
                Confirm Appointment →
              </button>

              <p className="form-note">
                Your appointment will initially have Pending status.
              </p>
            </form>
          </section>

          {/* FOOTER */}
          <footer className="footer">
            <div>
              <a className="logo footer-logo" href="#home">
                <span>✚</span> MediCare+
              </a>

              <p>Your health, our responsibility.</p>
            </div>

            <div className="footer-links">
              <button onClick={() => scrollTo("home")}>Home</button>
              <button onClick={() => scrollTo("about")}>About</button>
              <button onClick={() => scrollTo("doctors")}>Doctors</button>
              <button onClick={() => scrollTo("appointment")}>
                Appointment
              </button>
            </div>

            <p className="copyright">
              © 2026 MediCare+. All Rights Reserved.
            </p>
          </footer>
        </>
      )}
    </div>
  );
}

export default App;
