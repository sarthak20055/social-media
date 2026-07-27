// js/api.js
// Small wrapper around fetch() for talking to the backend REST API.
// Handles attaching the JWT token and parsing JSON responses.

const API_BASE = '/api'; // server serves the frontend too, so relative path works

const Auth = {
  getToken() {
    return localStorage.getItem('sm_token');
  },
  setToken(token) {
    localStorage.setItem('sm_token', token);
  },
  clearToken() {
    localStorage.removeItem('sm_token');
  },
  getUser() {
    const raw = localStorage.getItem('sm_user');
    return raw ? JSON.parse(raw) : null;
  },
  setUser(user) {
    localStorage.setItem('sm_user', JSON.stringify(user));
  },
  clearUser() {
    localStorage.removeItem('sm_user');
  },
  isLoggedIn() {
    return !!this.getToken();
  },
  logout() {
    this.clearToken();
    this.clearUser();
    window.location.href = '/login.html';
  },
};

/**
 * Core request helper.
 * @param {string} endpoint - e.g. '/posts'
 * @param {object} options - { method, body, isFormData }
 */
async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body = null, isFormData = false } = options;

  const headers = {};
  const token = Auth.getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isFormData && body) headers['Content-Type'] = 'application/json';

  const config = { method, headers };
  if (body) config.body = isFormData ? body : JSON.stringify(body);

  const res = await fetch(`${API_BASE}${endpoint}`, config);

  let data;
  try {
    data = await res.json();
  } catch (e) {
    data = { success: false, message: 'Invalid server response' };
  }

  if (!res.ok) {
    // If token is invalid/expired, force logout
    if (res.status === 401 && Auth.isLoggedIn()) {
      Auth.logout();
    }
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }

  return data;
}

// Convenience API methods, grouped by resource
const API = {
  // --- Auth ---
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  getMe: () => apiRequest('/auth/me'),

  // --- Users ---
  getUserProfile: (id) => apiRequest(`/users/${id}`),
  updateProfile: (formData) => apiRequest('/users/me', { method: 'PUT', body: formData, isFormData: true }),
  getDashboard: () => apiRequest('/users/me/dashboard'),
  searchUsers: (query) => apiRequest(`/users/search/${encodeURIComponent(query)}`),

  // --- Posts ---
  getFeed: (page = 1, limit = 10) => apiRequest(`/posts?page=${page}&limit=${limit}`),
  getPost: (id) => apiRequest(`/posts/${id}`),
  getPostsByUser: (id) => apiRequest(`/posts/user/${id}`),
  createPost: (formData) => apiRequest('/posts', { method: 'POST', body: formData, isFormData: true }),
  updatePost: (id, formData) => apiRequest(`/posts/${id}`, { method: 'PUT', body: formData, isFormData: true }),
  deletePost: (id) => apiRequest(`/posts/${id}`, { method: 'DELETE' }),
  toggleLike: (id) => apiRequest(`/posts/${id}/like`, { method: 'POST' }),

  // --- Comments ---
  getComments: (postId) => apiRequest(`/posts/${postId}/comments`),
  addComment: (postId, text) => apiRequest(`/posts/${postId}/comments`, { method: 'POST', body: { text } }),
  deleteComment: (commentId) => apiRequest(`/comments/${commentId}`, { method: 'DELETE' }),

  // --- Follow ---
  followUser: (id) => apiRequest(`/follow/${id}`, { method: 'POST' }),
  unfollowUser: (id) => apiRequest(`/follow/${id}`, { method: 'DELETE' }),
  getFollowers: (id) => apiRequest(`/follow/${id}/followers`),
  getFollowing: (id) => apiRequest(`/follow/${id}/following`),
};
