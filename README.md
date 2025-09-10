# Expense Tracker

A complete web application for expense tracking and trend analysis with PDF statement processing capabilities.

## Features

### Core Functionality
- **PDF Statement Processing**: Upload and parse PDF credit card statements
- **Transaction Management**: Extract, categorize, and manage transaction data
- **Automatic Categorization**: AI-powered expense categorization system
- **Interactive Analytics**: Monthly trends, category breakdowns, and spending patterns
- **Visual Reports**: Charts and graphs for expense analysis
- **Data Export**: Export transactions to CSV format

### Key Capabilities
- **Multi-bank Support**: Works with various credit card statement formats
- **Smart Parsing**: Extracts date, description, amount, and merchant information
- **Category Learning**: Learns from user corrections to improve categorization
- **Mobile Responsive**: Works on desktop, tablet, and mobile devices
- **Real-time Processing**: Live status updates during PDF processing

## Technology Stack

### Backend
- **Node.js** with Express.js framework
- **SQLite** database for data storage
- **PDF-Parse** for PDF text extraction
- **Multer** for file upload handling
- **JSON Web Tokens** for authentication
- **Joi** for data validation
- **Helmet** for security headers
- **Rate limiting** for API protection

### Frontend
- **React 18** with functional components and hooks
- **React Router** for navigation
- **React Query** for data fetching and caching
- **Styled Components** for styling
- **Chart.js** with React-ChartJS-2 for visualizations
- **React Dropzone** for file upload UI
- **React Hot Toast** for notifications

## Quick Start

### Prerequisites
- Node.js 16 or higher
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd expense-tracker
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Set up environment variables**
   ```bash
   # Backend environment
   cp backend/.env.example backend/.env
   ```
   
   Edit `backend/.env` with your configuration:
   ```env
   NODE_ENV=development
   PORT=5000
   DB_PATH=./database/expenses.db
   JWT_SECRET=your-super-secret-jwt-key
   UPLOAD_MAX_SIZE=10485760
   ```

4. **Initialize the database**
   ```bash
   npm run backend:dev
   ```
   The database will be created automatically on first run.

5. **Start the development servers**
   ```bash
   npm run dev
   ```
   
   This starts both backend (port 5000) and frontend (port 3000) servers.

### Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000/api

## Usage Guide

### 1. Upload PDF Statements
1. Navigate to the "Upload" page
2. Drag and drop PDF files or click to select
3. Wait for processing to complete
4. Review extracted transactions

### 2. Review Transactions
1. Go to "Transactions" page
2. Browse all extracted transactions
3. Use search and filters to find specific transactions
4. Export data as CSV if needed

### 3. Analyze Spending
1. Visit the "Dashboard" for overview
2. Check "Analytics" for detailed charts
3. Review spending trends by month
4. Analyze category breakdowns

### 4. Manage Categories
1. Go to "Categories" page
2. Review auto-categorized transactions
3. Manually categorize uncategorized items
4. Use auto-categorization for bulk processing

## API Documentation

### Upload Endpoints
- `POST /api/upload/statement` - Upload PDF statement
- `GET /api/upload/status/:id` - Check processing status
- `GET /api/upload/statements` - List all uploaded statements
- `DELETE /api/upload/statement/:id` - Delete statement

### Transaction Endpoints
- `GET /api/transactions` - Get transactions with filters
- `GET /api/transactions/:id` - Get single transaction
- `POST /api/transactions` - Create new transaction
- `PUT /api/transactions/:id` - Update transaction
- `DELETE /api/transactions/:id` - Delete transaction
- `GET /api/transactions/export/csv` - Export as CSV

### Analytics Endpoints
- `GET /api/analytics/trends/monthly` - Monthly spending trends
- `GET /api/analytics/categories` - Category breakdown
- `GET /api/analytics/merchants/top` - Top merchants
- `GET /api/analytics/insights` - Spending insights
- `GET /api/analytics/budget` - Budget comparison

## File Structure

```
expense-tracker/
├── backend/
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── middleware/      # Express middleware
│   ├── database/        # Database files
│   ├── uploads/         # Uploaded files
│   └── server.js        # Main server file
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Page components
│   │   ├── services/    # API services
│   │   ├── hooks/       # Custom hooks
│   │   └── styles/      # CSS styles
│   └── public/          # Static assets
└── package.json         # Root package.json
```

## Configuration

### Environment Variables

#### Backend (.env)
```env
NODE_ENV=development|production
PORT=5000
DB_PATH=./database/expenses.db
JWT_SECRET=your-jwt-secret
UPLOAD_MAX_SIZE=10485760
```

#### Frontend (.env)
```env
REACT_APP_API_URL=http://localhost:5000/api
```

### PDF Processing Configuration
The system automatically detects various credit card statement formats:
- Chase Bank
- Bank of America
- American Express
- Citibank
- Generic bank statements

## Security Features

- **File Upload Validation**: Only PDF files allowed, size limits enforced
- **Rate Limiting**: API request throttling
- **Input Validation**: Server-side validation with Joi
- **Security Headers**: Helmet.js for security headers
- **SQL Injection Protection**: Parameterized queries
- **XSS Protection**: Input sanitization

## Deployment

### Production Build
```bash
# Build frontend
cd frontend
npm run build

# Start backend in production
cd ../backend
NODE_ENV=production npm start
```

### Docker Deployment
```bash
# Build and run with Docker Compose
docker-compose up -d
```

### Environment Setup
1. Set `NODE_ENV=production`
2. Configure secure JWT secret
3. Set up proper CORS origins
4. Configure file upload limits
5. Set up SSL/HTTPS

## Troubleshooting

### Common Issues

1. **PDF Processing Fails**
   - Check PDF format compatibility
   - Verify file isn't corrupted
   - Try reprocessing from upload page

2. **Database Errors**
   - Ensure database directory exists
   - Check file permissions
   - Restart server to reinitialize

3. **Upload Errors**
   - Check file size (10MB limit)
   - Verify PDF format
   - Clear browser cache

### Logs and Debugging
- Backend logs: Check console output
- Frontend errors: Check browser console
- Network issues: Check browser network tab

## Contributing

1. Fork the repository
2. Create feature branch
3. Make changes with tests
4. Submit pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:
1. Check existing GitHub issues
2. Create new issue with detailed description
3. Include error logs and system information