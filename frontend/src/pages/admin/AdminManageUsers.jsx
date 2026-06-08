/*
WHY this component:
- Admin manages all users in the system
- Can create new users (including doctors for later profile setup)
- Can activate/deactivate accounts
- Filter by role
*/

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { adminAPI } from '../../services/api'
import Navbar from '../../components/Navbar'
import { toast } from 'react-toastify'
import {
  FaUsers, FaPlus, FaEdit, FaTrash, FaArrowLeft,
  FaSearch, FaUser, FaEnvelope, FaPhone
} from 'react-icons/fa'

function AdminManageUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [roleFilter, setRoleFilter] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState(null)

  const [formData, setFormData] = useState({
    email: '',
    full_name: '',
    password: '',
    phone: '',
    role: 'patient'
  })

  useEffect(() => {
    fetchUsers()
  }, [roleFilter])

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const res = await adminAPI.getUsers(roleFilter)
      setUsers(res.data)
    } catch (error) {
      toast.error('Failed to fetch users')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingUser) {
        await adminAPI.updateUser(editingUser.id, {
          full_name: formData.full_name,
          phone: formData.phone,
          role: formData.role
        })
        toast.success('User updated')
      } else {
        await adminAPI.createUser(formData)
        toast.success('User created')
      }
      setShowModal(false)
      setEditingUser(null)
      resetForm()
      fetchUsers()
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Operation failed')
    }
  }

  const handleEdit = (user) => {
    setEditingUser(user)
    setFormData({
      email: user.email,
      full_name: user.full_name,
      password: '',
      phone: user.phone || '',
      role: user.role
    })
    setShowModal(true)
  }

  const handleDeactivate = async (userId) => {
    if (!window.confirm('Are you sure you want to deactivate this user?')) return
    try {
      await adminAPI.deleteUser(userId)
      toast.success('User deactivated')
      fetchUsers()
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to deactivate user')
    }
  }

  const resetForm = () => {
    setFormData({
      email: '',
      full_name: '',
      password: '',
      phone: '',
      role: 'patient'
    })
  }

  const filteredUsers = users.filter(u =>
    u.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getRoleBadge = (role) => {
    return <span className={`badge badge-${role}`}>{role}</span>
  }

  return (
    <div className="page-container">
      <Navbar />

      <main className="container" style={{ padding: '2rem 1.5rem' }}>
        <div style={{ marginBottom: '2rem' }}>
          <Link to="/admin/dashboard" style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>
            <FaArrowLeft style={{ marginRight: '0.5rem' }} />Back to Dashboard
          </Link>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', marginTop: '0.5rem' }}>
            Manage Users
          </h1>
        </div>

        {/* Toolbar */}
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="btn btn-primary" onClick={() => { setEditingUser(null); resetForm(); setShowModal(true) }}>
            <FaPlus /> Add User
          </button>

          <div style={{ display: 'flex', gap: '0.5rem', flex: 1, justifyContent: 'flex-end' }}>
            {/* Role Filter */}
            <div style={{ display: 'flex', gap: '0.25rem' }}>
              {['', 'patient', 'doctor', 'admin'].map(role => (
                <button
                  key={role}
                  className={`btn btn-sm ${roleFilter === role ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setRoleFilter(role)}
                >
                  {role || 'All'}
                </button>
              ))}
            </div>

            {/* Search */}
            <div style={{ position: 'relative' }}>
              <FaSearch style={{
                position: 'absolute',
                left: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--gray-400)',
                fontSize: '0.8rem'
              }} />
              <input
                type="text"
                className="form-input"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: '2.25rem', width: '250px' }}
              />
            </div>
          </div>
        </div>

        {/* Users Table */}
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : filteredUsers.length === 0 ? (
          <div className="empty-state">
            <FaUsers className="empty-state-icon" />
            <h3>No users found</h3>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td style={{ fontWeight: '500' }}>
                      <FaUser style={{ marginRight: '0.5rem', color: 'var(--gray-400)' }} />
                      {user.full_name}
                    </td>
                    <td>
                      <FaEnvelope style={{ marginRight: '0.25rem', color: 'var(--gray-400)' }} />
                      {user.email}
                    </td>
                    <td>{user.phone || '-'}</td>
                    <td>{getRoleBadge(user.role)}</td>
                    <td>
                      <span className={`badge ${user.is_active ? 'badge-confirmed' : 'badge-cancelled'}`}>
                        {user.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.25rem' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(user)}>
                          <FaEdit /> Edit
                        </button>
                        {user.is_active && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeactivate(user.id)}>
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

        {/* User Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{editingUser ? 'Edit User' : 'Create New User'}</h2>
                <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  {!editingUser && (
                    <>
                      <div className="form-group">
                        <label className="form-label">Email *</label>
                        <input
                          type="email"
                          className="form-input"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Password *</label>
                        <input
                          type="password"
                          className="form-input"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          required
                          minLength={6}
                        />
                      </div>
                    </>
                  )}

                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Role *</label>
                    <select
                      className="form-select"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      required
                    >
                      <option value="patient">Patient</option>
                      <option value="doctor">Doctor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>

                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingUser ? 'Update User' : 'Create User'}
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

export default AdminManageUsers
