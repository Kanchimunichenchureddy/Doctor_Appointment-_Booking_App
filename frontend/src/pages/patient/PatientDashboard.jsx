/*
WHY this component:
- Main hub for patients after login
- Three main sections:
  1. View & book appointments with doctors
  2. View existing appointments
  3. Cancel appointments if needed

DESIGN:
- Tab-based interface for clean separation of concerns
- Doctor cards show specialization, fee, and availability
- Appointment cards show status with color-coded badges
*/

import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { patientAPI } from '../../services/api'
import { useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import { toast } from 'react-toastify'
import {
  FaUserMd, FaCalendarPlus, FaCalendarCheck,
  FaClock, FaMoneyBill, FaStethoscope,
  FaTimes, FaCheckCircle, FaInfoCircle
} from 'react-icons/fa'

function PatientDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('doctors')

  // Data states
  const [doctors, setDoctors] = useState([])
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)

  // Booking modal state
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [bookingDate, setBookingDate] = useState('')
  const [bookingReason, setBookingReason] = useState('')
  const [bookingLoading, setBookingLoading] = useState(false)

  // Fetch data on component mount and when tab changes
  useEffect(() => {
    fetchData()
  }, [activeTab])

  const fetchData = async () => {
    setLoading(true)
    try {
      if (activeTab === 'doctors') {
        const res = await patientAPI.getDoctors()
        setDoctors(res.data)
      }
      if (activeTab === 'appointments') {
        const res = await patientAPI.getAppointments()
        setAppointments(res.data)
      }
    } catch (error) {
      toast.error('Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  // Handle booking
  const handleBookAppointment = async (e) => {
    e.preventDefault()
    if (!bookingDate) {
      toast.error('Please select a date and time')
      return
    }

    setBookingLoading(true)
    try {
      await patientAPI.bookAppointment({
        doctor_id: selectedDoctor.id,
        appointment_date: new Date(bookingDate).toISOString(),
        reason: bookingReason
      })
      toast.success('Appointment booked successfully!')
      setShowBookingModal(false)
      setSelectedDoctor(null)
      setBookingDate('')
      setBookingReason('')
      fetchData()
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to book appointment')
    } finally {
      setBookingLoading(false)
    }
  }

  // Handle cancel
  const handleCancelAppointment = async (appointmentId) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return

    try {
      await patientAPI.cancelAppointment(appointmentId)
      toast.success('Appointment cancelled')
      fetchData()
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to cancel appointment')
    }
  }

  // Format date for display
  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusBadge = (status) => {
    return <span className={`badge badge-${status}`}>{status}</span>
  }

  return (
    <div className="page-container">
      <Navbar />

      <main className="container" style={{ padding: '2rem 1.5rem' }}>
        {/* Welcome Section */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.25rem' }}>
            Welcome, {user?.full_name}! 👋
          </h1>
          <p style={{ color: 'var(--gray-500)' }}>
            Manage your appointments and find the right doctor
          </p>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
          <button
            className={`btn ${activeTab === 'doctors' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('doctors')}
          >
            <FaUserMd /> Browse Doctors
          </button>
          <button
            className={`btn ${activeTab === 'appointments' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('appointments')}
          >
            <FaCalendarCheck /> My Appointments
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
          </div>
        ) : (
          <>
            {/* ============ DOCTORS TAB ============ */}
            {activeTab === 'doctors' && (
              <div>
                <h2 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '1rem' }}>
                  Available Doctors
                </h2>
                {doctors.length === 0 ? (
                  <div className="empty-state">
                    <FaUserMd className="empty-state-icon" />
                    <h3>No doctors available</h3>
                    <p>Please check back later</p>
                  </div>
                ) : (
                  <div className="grid-2">
                    {doctors.map((doctor) => (
                      <div key={doctor.id} className="card" style={{ marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '0.25rem' }}>
                              {doctor.user?.full_name}
                            </h3>
                            <p style={{ color: 'var(--primary)', fontWeight: '500', marginBottom: '0.5rem' }}>
                              <FaStethoscope style={{ marginRight: '0.5rem' }} />
                              {doctor.specialization}
                            </p>
                            {doctor.qualification && (
                              <p style={{ fontSize: '0.8rem', color: 'var(--gray-500)', marginBottom: '0.25rem' }}>
                                📚 {doctor.qualification}
                              </p>
                            )}
                            <p style={{ fontSize: '0.8rem', color: 'var(--gray-500)', marginBottom: '0.25rem' }}>
                              ⏱️ {doctor.experience_years} years experience
                            </p>
                            <p style={{ fontSize: '0.8rem', color: 'var(--gray-500)' }}>
                              🕐 {doctor.available_from} - {doctor.available_to}
                            </p>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <p style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--secondary)' }}>
                              ₹{doctor.consultation_fee}
                            </p>
                            <p style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>per visit</p>
                          </div>
                        </div>
                        <button
                          className="btn btn-primary"
                          style={{ width: '100%', marginTop: '1rem' }}
                          onClick={() => {
                            setSelectedDoctor(doctor)
                            setShowBookingModal(true)
                          }}
                        >
                          <FaCalendarPlus /> Book Appointment
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ============ APPOINTMENTS TAB ============ */}
            {activeTab === 'appointments' && (
              <div>
                <h2 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '1rem' }}>
                  My Appointments
                </h2>
                {appointments.length === 0 ? (
                  <div className="empty-state">
                    <FaCalendarCheck className="empty-state-icon" />
                    <h3>No appointments yet</h3>
                    <p>Browse doctors to book your first appointment</p>
                  </div>
                ) : (
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Doctor</th>
                          <th>Specialization</th>
                          <th>Date & Time</th>
                          <th>Reason</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {appointments.map((apt) => (
                          <tr key={apt.id}>
                            <td style={{ fontWeight: '500' }}>
                              {apt.doctor?.user?.full_name}
                            </td>
                            <td>{apt.doctor?.specialization}</td>
                            <td>
                              <FaClock style={{ marginRight: '0.25rem', color: 'var(--gray-400)' }} />
                              {formatDate(apt.appointment_date)}
                            </td>
                            <td style={{ maxWidth: '200px' }}>
                              {apt.reason || '-'}
                            </td>
                            <td>{getStatusBadge(apt.status)}</td>
                            <td>
                              {(apt.status === 'pending' || apt.status === 'confirmed') && (
                                <button
                                  className="btn btn-danger btn-sm"
                                  onClick={() => handleCancelAppointment(apt.id)}
                                >
                                  <FaTimes /> Cancel
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ============ BOOKING MODAL ============ */}
        {showBookingModal && selectedDoctor && (
          <div className="modal-overlay" onClick={() => setShowBookingModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Book Appointment</h2>
                <button className="modal-close" onClick={() => setShowBookingModal(false)}>×</button>
              </div>
              <form onSubmit={handleBookAppointment}>
                <div className="modal-body">
                  <div style={{
                    background: 'var(--primary-light)',
                    padding: '1rem',
                    borderRadius: 'var(--radius)',
                    marginBottom: '1.5rem'
                  }}>
                    <p style={{ fontWeight: '600' }}>Dr. {selectedDoctor.user?.full_name}</p>
                    <p style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                      {selectedDoctor.specialization} • ₹{selectedDoctor.consultation_fee}
                    </p>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Select Date & Time *</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      required
                      min={new Date().toISOString().slice(0, 16)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Reason for Visit</label>
                    <textarea
                      className="form-textarea"
                      placeholder="Describe your symptoms or reason for visit..."
                      value={bookingReason}
                      onChange={(e) => setBookingReason(e.target.value)}
                    />
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowBookingModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={bookingLoading}
                  >
                    {bookingLoading ? 'Booking...' : (
                      <>
                        <FaCalendarPlus /> Confirm Booking
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default PatientDashboard
