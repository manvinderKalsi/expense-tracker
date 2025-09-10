import axios from 'axios';

// Create axios instance
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5001/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.message || error.message || 'An error occurred';
    return Promise.reject(new Error(message));
  }
);

// Transaction API
export const transactionAPI = {
  // Get all transactions with filters
  getAll: (filters = {}) => api.get('/transactions', { params: filters }),
  
  // Get single transaction
  getById: (id) => api.get(`/transactions/${id}`),
  
  // Create new transaction
  create: (data) => api.post('/transactions', data),
  
  // Update transaction
  update: (id, data) => api.put(`/transactions/${id}`, data),
  
  // Update transaction category
  updateCategory: (id, category, subcategory) => 
    api.patch(`/transactions/${id}/category`, { category, subcategory }),
  
  // Delete transaction
  delete: (id) => api.delete(`/transactions/${id}`),
  
  // Bulk categorize transactions
  bulkCategorize: (transactionIds, category, subcategory) =>
    api.patch('/transactions/bulk/categorize', { transactionIds, category, subcategory }),
  
  // Auto-categorize uncategorized transactions
  autoCategorize: (limit = 100) => 
    api.post('/transactions/auto-categorize', { limit }),
  
  // Export transactions to CSV
  exportCSV: (filters = {}) => 
    api.get('/transactions/export/csv', { 
      params: filters,
      responseType: 'blob'
    }),
  
  // Search transactions
  search: (query, filters = {}) => 
    api.get('/transactions', { params: { search: query, ...filters } })
};

// Upload API
export const uploadAPI = {
  // Upload PDF statement
  uploadStatement: (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    
    return api.post('/upload/statement', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress
    });
  },
  
  // Check processing status
  getStatus: (statementId) => api.get(`/upload/status/${statementId}`),
  
  // Get all statements
  getStatements: () => api.get('/upload/statements'),
  
  // Delete statement
  deleteStatement: (statementId) => api.delete(`/upload/statement/${statementId}`),
  
  // Reprocess failed statement
  reprocessStatement: (statementId) => api.post(`/upload/reprocess/${statementId}`)
};

// Analytics API
export const analyticsAPI = {
  // Get monthly spending trends
  getMonthlyTrends: (year) => 
    api.get('/analytics/trends/monthly', { params: { year } }),
  
  // Get category breakdown
  getCategoryBreakdown: (startDate, endDate) =>
    api.get('/analytics/categories', { params: { startDate, endDate } }),
  
  // Get top merchants
  getTopMerchants: (startDate, endDate, limit = 10) =>
    api.get('/analytics/merchants/top', { params: { startDate, endDate, limit } }),
  
  // Get year-over-year comparison
  getYearOverYearComparison: (category) =>
    api.get('/analytics/comparison/year-over-year', { params: { category } }),
  
  // Get spending insights
  getInsights: () => api.get('/analytics/insights'),
  
  // Get budget comparison
  getBudgetComparison: (month, year) =>
    api.get('/analytics/budget', { params: { month, year } }),
  
  // Get daily spending patterns
  getDailyPatterns: (days = 30) =>
    api.get('/analytics/patterns/daily', { params: { days } })
};

export default api;