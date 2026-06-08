/*
WHY this component:
- New patients create an account here
- Form validates all required fields before submission
- Redirects to login after successful registration
*/

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { FaEnvelope, FaLock, FaUser, FaPhone, FaUserPlus } from 'react-icons/fa'

function PatientRegister() {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: ''
  })
  const { patientRegister, loading } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const success = await patientRegister(formData)
    if (success) {
      navigate('/patient/login')
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h1>🏥 Patient Registration</h1>
          <p>Create your account to book appointments</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">
              <FaUser style={{ marginRight: '0.5rem' }} />
              Full Name
            </label>
            <input
              type="text"
              name="full_name"
              className="form-input"
              placeholder="John Doe"
              value={formData.full_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              <FaEnvelope style={{ marginRight: '0.5rem' }} />
              Email Address
            </label>
            <input
              type="email"
              name="email"
              className="form-input"
              placeholder="patient@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              <FaPhone style={{ marginRight: '0.5rem' }} />
              Phone Number (optional)
            </label>
            <input
              type="tel"
              name="phone"
              className="form-input"
              placeholder="+1 234 567 890"
              value={formData.phone}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              <FaLock style={{ marginRight: '0.5rem' }} />
              Password
            </label>
            <input
              type="password"
              name="password"
              className="form-input"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              required
              minLength={6}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '1rem' }}
            disabled={loading}
          >
            {loading ? 'Creating Account...' : (
              <>
                <FaUserPlus />
                Create Account
              </>
            )}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account?{' '}
          <Link to="/patient/login">Sign in</Link>
        </div>

        <div className="auth-footer" style={{ marginTop: '0.5rem' }}>
          <Link to="/" style={{ color: 'var(--gray-500)' }}>← Back to Home</Link>
        </div>
      </div>
    </div>
  )
}

export default PatientRegister
