# Construction Portfolio Website - Dynamic Version

A fully dynamic construction portfolio website with admin panel for content management.

## Features

### Frontend
- **Responsive Design**: Mobile-first approach with modern UI
- **Portfolio Gallery**: Dynamic image loading from API
- **Service Showcase**: Tabbed interface for different services
- **Contact Form**: Client-side validation and submission
- **SEO Optimized**: Comprehensive meta tags and structured data

### Backend
- **Node.js/Express Server**: RESTful API with authentication
- **SQLite Database**: Lightweight, file-based database
- **File Upload**: Image processing with thumbnails
- **JWT Authentication**: Secure admin access
- **Image Optimization**: Automatic resizing and compression

### Admin Panel
- **Secure Login**: JWT-based authentication
- **Image Management**: Upload, edit, delete portfolio images
- **Auto-Categorization**: Smart image categorization
- **Bulk Operations**: Select and delete multiple images
- **Real-time Stats**: Live portfolio statistics

## Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- PostgreSQL (v12 or higher)

### Installation

1. **Install PostgreSQL**
   - Download and install PostgreSQL from [postgresql.org](https://www.postgresql.org/download/)
   - Create a database named `construction_portfolio`
   - Note your database credentials (username, password, port)

2. **Configure Environment**
   ```bash
   cp env.example .env
   ```
   Edit `.env` with your PostgreSQL credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=construction_portfolio
   DB_USER=postgres
   DB_PASSWORD=your_password
   ```

3. **Install Dependencies**
   ```bash
   npm install
   ```

4. **Initialize Database**
   ```bash
   npm run init-db
   ```

5. **Start the Server**
   ```bash
   npm start
   ```

6. **Access the Application**
   - **Main Website**: http://localhost:3000
   - **Admin Panel**: http://localhost:3000/admin.html

### Default Admin Credentials
- **Username**: `admin`
- **Password**: `admin123`

> ⚠️ **Important**: Change the default password in production!

## Development

### Development Mode
```bash
npm run dev
```
This uses nodemon for automatic server restarts.

### Project Structure
```
├── server.js              # Main server file
├── package.json           # Dependencies and scripts
├── portfolio.db           # SQLite database (created automatically)
├── uploads/               # Uploaded images
│   ├── thumbnails/        # Generated thumbnails
│   └── [image files]      # Original images
├── index.html             # Main website
├── admin.html             # Admin panel
├── script.js              # Frontend JavaScript
├── admin.js               # Admin panel JavaScript
├── style.css              # Main stylesheet
├── admin.css              # Admin panel styles
└── README.md              # This file
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - Admin login

### Portfolio Management
- `GET /api/portfolio` - Get all portfolio images
- `GET /api/portfolio/:id` - Get single image
- `POST /api/portfolio` - Upload new image (Admin only)
- `PUT /api/portfolio/:id` - Update image details (Admin only)
- `DELETE /api/portfolio/:id` - Delete image (Admin only)
- `POST /api/portfolio/bulk-delete` - Bulk delete images (Admin only)
- `GET /api/portfolio/stats` - Get portfolio statistics

### Query Parameters
- `category` - Filter by category (construction, renovation, interior)
- `limit` - Limit number of results
- `offset` - Pagination offset

## Configuration

### Environment Variables
Create a `.env` file for production:
```env
PORT=3000
JWT_SECRET=your-super-secret-jwt-key
NODE_ENV=production
```

### Database
The PostgreSQL database is initialized automatically. To reset:
```bash
# Drop and recreate the database
psql -U postgres -c "DROP DATABASE IF EXISTS construction_portfolio;"
psql -U postgres -c "CREATE DATABASE construction_portfolio;"
npm run init-db
```

### File Storage
- Images are stored in `uploads/` directory
- Thumbnails are automatically generated in `uploads/thumbnails/`
- Maximum file size: 20MB
- Supported formats: JPG, PNG, GIF, WebP

## Security Features

- **JWT Authentication**: Secure admin access
- **Rate Limiting**: API request throttling
- **File Validation**: Image type and size validation
- **SQL Injection Protection**: Parameterized queries
- **CORS Configuration**: Cross-origin request handling
- **Helmet.js**: Security headers

## Admin Panel Features

### Image Upload
- **Drag & Drop**: Easy file upload
- **Auto-Categorization**: Smart category detection
- **Progress Tracking**: Real-time upload progress
- **Batch Upload**: Multiple files at once

### Image Management
- **Edit Details**: Title, location, category, description
- **Bulk Operations**: Select multiple images
- **Filtering**: Filter by category
- **Statistics**: Live portfolio stats

### Settings
- **Image Quality**: Control compression level
- **Auto-Resize**: Automatic image resizing
- **File Size Limits**: Configurable upload limits

## Deployment

### Production Setup

1. **Install Dependencies**
   ```bash
   npm install --production
   ```

2. **Set Environment Variables**
   ```bash
   export NODE_ENV=production
   export JWT_SECRET=your-production-secret
   export PORT=3000
   ```

3. **Start Server**
   ```bash
   npm start
   ```

### Using PM2 (Recommended)
```bash
npm install -g pm2
pm2 start server.js --name "construction-portfolio"
pm2 startup
pm2 save
```

### Using Docker
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## Troubleshooting

### Common Issues

1. **Port Already in Use**
   ```bash
   # Kill process using port 3000
   lsof -ti:3000 | xargs kill -9
   ```

2. **Database Locked**
   ```bash
   # Remove database file to reset
   rm portfolio.db
   npm start
   ```

3. **Upload Fails**
   - Check file size (max 20MB)
   - Verify file format (images only)
   - Ensure uploads directory exists

4. **Admin Login Issues**
   - Verify server is running
   - Check browser console for errors
   - Try default credentials: admin/admin123

### Logs
Server logs are displayed in the console. For production, consider using a logging service.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review server logs
3. Create an issue with detailed information

---

**Built with ❤️ for construction professionals**
