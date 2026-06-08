/*
WHY this component:
- Admin can create new doctor profiles (linked to existing user accounts)
- Edit doctor details (specialization, fees, availability)
- Deactivate doctors (soft delete)
*/

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { adminAPI } from '../../services/api'
import Navbar from '../../components/Navbar'
import { toast } from 'react-toastify'
import {
  FaUserMd, FaPlus, FaEdit, FaTrash, FaArrowLeft,
  FaStethoscope, FaMoneyBill, FaClock
} from 'react-icons/fa'
import './AdminManageDoctors.css'

function AdminManageDoctors() {
  const [doctors, setDoctors] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingDoctor, setEditingDoctor] = useState(null)

  const [formData, setFormData] = useState({
    user_id: '',
    specialization: '',
    bio: '',
    qualification: '',
    experience_years: 0,
    consultation_fee: 500,
    available_from: '09:00',
    available_to: '17:00'
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [docRes, userRes] = await Promise.all([
        adminAPI.getDoctors(),
        adminAPI.getUsers()
      ])
      setDoctors(docRes.data)
      setUsers(userRes.data)
    } catch (error) {
      toast.error('Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingDoctor) {
        await adminAPI.updateDoctor(editingDoctor.id, {
          specialization: formData.specialization,
          bio: formData.bio,
          qualification: formData.qualification,
          experience_years: parseInt(formData.experience_years),
          consultation_fee: parseInt(formData.consultation_fee),
          available_from: formData.available_from,
          available_to: formData.available_to
        })
        toast.success('Doctor updated successfully')
      } else {
        await adminAPI.createDoctor(formData)
        toast.success('Doctor created successfully')
      }
      setShowModal(false)
      setEditingDoctor(null)
      resetForm()
      fetchData()
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Operation failed')
    }
  }

  const handleEdit = (doctor) => {
    setEditingDoctor(doctor)
    setFormData({
      user_id: doctor.user_id,
      specialization: doctor.specialization,
      bio: doctor.bio || '',
      qualification: doctor.qualification || '',
      experience_years: doctor.experience_years,
      consultation_fee: doctor.consultation_fee,
      available_from: doctor.available_from,
      available_to: doctor.available_to
    })
    setShowModal(true)
  }

  const handleDelete = async (doctorId) => {
    if (!window.confirm('Are you sure you want to deactivate this doctor?')) return;
    try {
      await adminAPI.deleteDoctor(doctorId)
      toast.success('Doctor deactivated')
      fetchData()
    } catch (error) {
      toast.error('Failed to deactivate doctor')
    }
  }

  const resetForm = () => {
    setFormData({
      user_id: '',
      specialization: '',
      bio: '',
      qualification: '',
      experience_years: 0,
      consultation_fee: 500,
      available_from: '09:00',
      available_to: '17:00'
    })
  }

  // Filter users that don't have a doctor profile yet (for new doctor creation)
  const availableUsers = users.filter(u =>
    u.role === 'doctor' && !doctors.some(d => d.user_id === u.id)
  )

  return (
    <div className="page-container">
      <Navbar />

      <main className="container" style={{ padding: '2rem 1.5rem' }}>
        <div style={{ marginBottom: '2rem' }}>
          <Link to="/admin/dashboard" style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>
            <FaArrowLeft style={{ marginRight: '0.5rem' }} />Back to Dashboard
          </Link>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', marginTop: '0.5rem' }}>
            Manage Doctors
          </h1>
        </div>

        <button
          className="btn btn-primary"
          style={{ marginBottom: '1.5rem' }}
          onClick={() => {
            setEditingDoctor(null)
            resetForm()
            setShowModal(true)
          }}
        >
          <FaPlus /> Add New Doctor
        </button>

        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : doctors.length === 0 ? (
          <div className="empty-state">
            <FaUserMd className="empty-state-icon" />
            <h3>No doctors yet</h3>
            <p>Add your first doctor to get started</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Specialization</th>
                  <th>Fee</th>
                  <th>Hours</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((doc) => (
                  <tr key={doc.id}>
                    <td style={{ fontWeight: '500' }}>
                      {doc.user?.full_name || 'N/A'}
                      <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>{doc.user?.email}</div>
                    </td>
                    <td><FaStethoscope style={{ marginRight: '0.25rem' }} />{doc.specialization}</td>
                    <td>₹{doc.consultation_fee}</td>
                    <td><FaClock style={{ marginRight: '0.25rem' }} />{doc.available_from} - {doc.available_to}</td>
                    <td>
                      <span className={`badge ${doc.is_available ? 'badge-confirmed' : 'badge-cancelled'}`}>
                        {doc.is_available ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.25rem' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(doc)}>
                          <FaEdit /> Edit
                        </button>
                        {doc.is_available && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(doc.id)}>
                            <FaTrash /> Deactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{editingDoctor ? 'Edit Doctor' : 'Add New Doctor'}</h2>
                <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  {!editingDoctor && (
                    <div className="form-group">
                      <label className="form-label">Select User *</label>
                      <select
                        className="form-select"
                        value={formData.user_id}
                        onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                        required
                      >
                        <option value="">Choose a user...</option>
                        {availableUsers.map(u => (
                          <option key={u.id} value={u.id}>
                            {u.full_name} ({u.email})
                          </option>
                        ))}
                      </select>
                      <p style={{ fontSize: '0.75rem', color: 'var(--gray-400)', marginTop: '0.25rem' }}>
                        Note: User role will be set to "doctor" automatically
                      </p>
                    </div>
                  )}

                  <div className="form-group">
                    <label className="form-label">Specialization *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Cardiology, Dermatology"
                      value={formData.specialization}
                      onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Qualification</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. MBBS, MD"
                      value={formData.qualification}
                      onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Experience (years)</label>
                      <input
                        type="number"
                        className="form-input"
                        value={formData.experience_years}
                        onChange={(e) => setFormData({ ...formData, experience_years: e.target.value })}
                        min="0"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Fee (₹)</label>
                      <input
                        type="number"
                        className="form-input"
                        value={formData.consultation_fee}
                        onChange={(e) => setFormData({ ...formData, consultation_fee: e.target.value })}
                        min="0"
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Available From</label>
                      <input
                        type="time"
                        className="form-input"
                        value={formData.available_from}
                        onChange={(e) => setFormData({ ...formData, available_from: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Available To</label>
                      <input
                        type="time"
                        className="form-input"
                        value={formData.available_to}
                        onChange={(e) => setFormData({ ...formData, available_to: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Bio</label>
                    <textarea
                      className="form-textarea"
                      placeholder="Doctor's bio..."
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    />
                  </div>
                </div>

                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingDoctor ? 'Update Doctor' : 'Create Doctor'}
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

export default AdminManageDoctors
