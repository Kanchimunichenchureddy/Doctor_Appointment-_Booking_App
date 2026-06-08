/*
WHY this file:
- Centralizes ALL API calls in one place
- Instead of writing fetch/axios calls in every component,
  we have a clean API layer that handles:
  1. Base URL configuration
  2. Attaching JWT token to every request automatically
  3. Error handling (401 -> redirect to login)
  4. Consistent request/response format

HOW it works:
- Each function makes an API call and returns the response
- Components just call: api.getPatientProfile() or api.bookAppointment(data)
- If token expires, user is automatically logged out
*/

import axios from 'axios'

// Create axios instance with base configuration
const API = axios.create({
  baseURL: '',  // Empty because Vite proxy handles /api forwarding
  headers: {
    'Content-Type': 'application/json'
  }
})

// INTERCEPTOR: Automatically attach JWT token to every request
// WHY: Instead of manually adding token to each request, this does it once
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// INTERCEPTOR: Handle authentication errors globally
// WHY: If token expires, redirect to login instead of showing errors everywhere
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/'
    }
    return Promise.reject(error)
  }
)


// ============ PATIENT API ============

export const patientAPI = {
  register: (data) => API.post('/api/patient/register', data),
  login: (data) => API.post('/api/patient/login', data),
  getProfile: () => API.get('/api/patient/profile'),
  getDoctors: () => API.get('/api/patient/doctors'),
  getDoctorDetail: (id) => API.get(`/api/patient/doctors/${id}`),
  bookAppointment: (data) => API.post('/api/patient/appointments', data),
  getAppointments: () => API.get('/api/patient/appointments'),
  cancelAppointment: (id) => API.put(`/api/patient/appointments/${id}/cancel`),
}


// ============ DOCTOR API ============

export const doctorAPI = {
  login: (data) => API.post('/api/doctor/login', data),
  getProfile: () => API.get('/api/doctor/profile'),
  getAppointments: (statusFilter) => {
    const params = statusFilter ? `?status_filter=${statusFilter}` : ''
    return API.get(`/api/doctor/appointments${params}`)
  },
  getAppointmentDetail: (id) => API.get(`/api/doctor/appointments/${id}`),
  updateAppointment: (id, data) => API.put(`/api/doctor/appointments/${id}`, data),
}


// ============ ADMIN API ============

export const adminAPI = {
  login: (data) => API.post('/api/admin/login', data),
  getProfile: () => API.get('/api/admin/profile'),
  getDashboard: () => API.get('/api/admin/dashboard'),
  getUsers: (roleFilter) => {
    const params = roleFilter ? `?role_filter=${roleFilter}` : ''
    return API.get(`/api/admin/users${params}`)
  },
  createUser: (data) => API.post('/api/admin/users', data),
  updateUser: (id, data) => API.put(`/api/admin/users/${id}`, data),
  deleteUser: (id) => API.delete(`/api/admin/users/${id}`),
  getDoctors: () => API.get('/api/admin/doctors'),
  createDoctor: (data) => API.post('/api/admin/doctors', data),
  updateDoctor: (id, data) => API.put(`/api/admin/doctors/${id}`, data),
  deleteDoctor: (id) => API.delete(`/api/admin/doctors/${id}`),
  getAppointments: (statusFilter) => {
    const params = statusFilter ? `?status_filter=${statusFilter}` : ''
    return API.get(`/api/admin/appointments${params}`)
  },
}

export default API
