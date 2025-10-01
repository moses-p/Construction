const express = require('express');
const multer = require('multer');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { query, testConnection, closePool } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Security middleware
app.use(helmet());
app.use(cors({
    origin: ['http://localhost:3001', 'http://127.0.0.1:3001'], // Frontend will run on port 3001
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Backend API only - no static file serving

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
const thumbnailsDir = path.join(__dirname, 'uploads', 'thumbnails');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(thumbnailsDir)) {
    fs.mkdirSync(thumbnailsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 20 * 1024 * 1024 // 20MB limit
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'), false);
        }
    }
});

// Initialize database
const initializeDatabase = async () => {
    try {
        // Test database connection
        const connected = await testConnection();
        if (!connected) {
            console.error('❌ Database connection failed. Please check your PostgreSQL configuration.');
            process.exit(1);
        }

        console.log('✅ Database connection verified');
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        process.exit(1);
    }
};

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

// Helper function to generate thumbnails
const generateThumbnail = async (inputPath, outputPath, width = 300, height = 200) => {
    try {
        await sharp(inputPath)
            .resize(width, height, { fit: 'cover' })
            .jpeg({ quality: 80 })
            .toFile(outputPath);
        return true;
    } catch (error) {
        console.error('Error generating thumbnail:', error);
        return false;
    }
};

// Helper function to get image dimensions
const getImageDimensions = async (filePath) => {
    try {
        const metadata = await sharp(filePath).metadata();
        return { width: metadata.width, height: metadata.height };
    } catch (error) {
        console.error('Error getting image dimensions:', error);
        return { width: 0, height: 0 };
    }
};

// API Routes

// Authentication routes
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password required' });
    }

    try {
        const result = await query("SELECT * FROM admin_users WHERE username = $1", [username]);
        
        if (result.rows.length === 0 || !bcrypt.compareSync(password, result.rows[0].password_hash)) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = result.rows[0];

        // Update last login
        await query("UPDATE admin_users SET last_login = CURRENT_TIMESTAMP WHERE id = $1", [user.id]);

        const token = jwt.sign(
            { id: user.id, username: user.username },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Database error' });
    }
});

// Get all portfolio images
app.get('/api/portfolio', async (req, res) => {
    const { category, limit = 50, offset = 0 } = req.query;
    
    try {
        let queryText = "SELECT * FROM portfolio_images WHERE is_active = true";
        let params = [];
        let paramCount = 0;

        if (category && category !== 'all') {
            paramCount++;
            queryText += ` AND category = $${paramCount}`;
            params.push(category);
        }

        paramCount++;
        queryText += ` ORDER BY upload_date DESC LIMIT $${paramCount}`;
        params.push(parseInt(limit));
        
        paramCount++;
        queryText += ` OFFSET $${paramCount}`;
        params.push(parseInt(offset));

        const result = await query(queryText, params);

        // Add full URLs for images
        const images = result.rows.map(row => ({
            ...row,
            image_url: `/uploads/${row.filename}`,
            thumbnail_url: `/uploads/thumbnails/${row.filename}`
        }));

        res.json(images);
    } catch (error) {
        console.error('Error fetching portfolio images:', error);
        res.status(500).json({ error: 'Database error' });
    }
});

// Get portfolio statistics
app.get('/api/portfolio/stats', async (req, res) => {
    try {
        const queries = [
            "SELECT COUNT(*) as total FROM portfolio_images WHERE is_active = true",
            "SELECT COUNT(*) as construction FROM portfolio_images WHERE category = 'construction' AND is_active = true",
            "SELECT COUNT(*) as renovation FROM portfolio_images WHERE category = 'renovation' AND is_active = true",
            "SELECT COUNT(*) as interior FROM portfolio_images WHERE category = 'interior' AND is_active = true"
        ];

        const results = await Promise.all(queries.map(q => query(q)));
        
        res.json({
            total: parseInt(results[0].rows[0].total),
            construction: parseInt(results[1].rows[0].construction),
            renovation: parseInt(results[2].rows[0].renovation),
            interior: parseInt(results[3].rows[0].interior)
        });
    } catch (error) {
        console.error('Error fetching portfolio stats:', error);
        res.status(500).json({ error: 'Database error' });
    }
});

// Get single portfolio image
app.get('/api/portfolio/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const result = await query("SELECT * FROM portfolio_images WHERE id = $1 AND is_active = true", [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Image not found' });
        }

        const row = result.rows[0];
        res.json({
            ...row,
            image_url: `/uploads/${row.filename}`,
            thumbnail_url: `/uploads/thumbnails/${row.filename}`
        });
    } catch (error) {
        console.error('Error fetching portfolio image:', error);
        res.status(500).json({ error: 'Database error' });
    }
});

// Upload new portfolio image (Admin only)
app.post('/api/portfolio', authenticateToken, upload.single('image'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No image file provided' });
        }

        const { title, location, category, description } = req.body;

        if (!title || !location || !category) {
            // Clean up uploaded file if validation fails
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ error: 'Title, location, and category are required' });
        }

        if (!['construction', 'renovation', 'interior'].includes(category)) {
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ error: 'Invalid category' });
        }

        // Get image dimensions
        const dimensions = await getImageDimensions(req.file.path);

        // Generate thumbnail
        const thumbnailPath = path.join(thumbnailsDir, req.file.filename);
        await generateThumbnail(req.file.path, thumbnailPath);

        // Save to database
        const result = await query(`
            INSERT INTO portfolio_images 
            (title, location, category, description, filename, original_filename, file_size, mime_type, width, height)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING id
        `, [
            title,
            location,
            category,
            description || '',
            req.file.filename,
            req.file.originalname,
            req.file.size,
            req.file.mimetype,
            dimensions.width,
            dimensions.height
        ]);

        res.status(201).json({
            id: result.rows[0].id,
            message: 'Image uploaded successfully',
            image_url: `/uploads/${req.file.filename}`,
            thumbnail_url: `/uploads/thumbnails/${req.file.filename}`
        });

    } catch (error) {
        console.error('Upload error:', error);
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        res.status(500).json({ error: 'Upload failed' });
    }
});

// Update portfolio image (Admin only)
app.put('/api/portfolio/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { title, location, category, description } = req.body;

    if (!title || !location || !category) {
        return res.status(400).json({ error: 'Title, location, and category are required' });
    }

    if (!['construction', 'renovation', 'interior'].includes(category)) {
        return res.status(400).json({ error: 'Invalid category' });
    }

    try {
        const result = await query(`
            UPDATE portfolio_images 
            SET title = $1, location = $2, category = $3, description = $4, updated_at = CURRENT_TIMESTAMP
            WHERE id = $5 AND is_active = true
        `, [title, location, category, description, id]);

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Image not found' });
        }

        res.json({ message: 'Image updated successfully' });
    } catch (error) {
        console.error('Error updating portfolio image:', error);
        res.status(500).json({ error: 'Database error' });
    }
});

// Delete portfolio image (Admin only)
app.delete('/api/portfolio/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
        // First get the image info to delete files
        const result = await query("SELECT filename FROM portfolio_images WHERE id = $1 AND is_active = true", [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Image not found' });
        }

        const row = result.rows[0];

        // Soft delete from database
        await query("UPDATE portfolio_images SET is_active = false WHERE id = $1", [id]);

        // Delete physical files
        const imagePath = path.join(uploadsDir, row.filename);
        const thumbnailPath = path.join(thumbnailsDir, row.filename);

        if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
        }
        if (fs.existsSync(thumbnailPath)) {
            fs.unlinkSync(thumbnailPath);
        }

        res.json({ message: 'Image deleted successfully' });
    } catch (error) {
        console.error('Error deleting portfolio image:', error);
        res.status(500).json({ error: 'Database error' });
    }
});

// Bulk delete images (Admin only)
app.post('/api/portfolio/bulk-delete', authenticateToken, async (req, res) => {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ error: 'Array of IDs required' });
    }

    try {
        // Get filenames for cleanup
        const placeholders = ids.map((_, index) => `$${index + 1}`).join(',');
        const result = await query(`SELECT filename FROM portfolio_images WHERE id IN (${placeholders}) AND is_active = true`, ids);

        // Soft delete from database
        const deleteResult = await query(`UPDATE portfolio_images SET is_active = false WHERE id IN (${placeholders})`, ids);

        // Delete physical files
        result.rows.forEach(row => {
            const imagePath = path.join(uploadsDir, row.filename);
            const thumbnailPath = path.join(thumbnailsDir, row.filename);

            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
            if (fs.existsSync(thumbnailPath)) {
                fs.unlinkSync(thumbnailPath);
            }
        });

        res.json({ 
            message: `${deleteResult.rowCount} images deleted successfully`,
            deleted_count: deleteResult.rowCount
        });
    } catch (error) {
        console.error('Error bulk deleting portfolio images:', error);
        res.status(500).json({ error: 'Database error' });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File too large. Maximum size is 20MB.' });
        }
    }
    
    console.error('Server error:', error);
    res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});

// Start server
const startServer = async () => {
    try {
        // Initialize database first
        await initializeDatabase();
        
        // Start the server
        app.listen(PORT, () => {
            console.log(`🚀 Server running on http://localhost:${PORT}`);
            console.log(`📁 Uploads directory: ${uploadsDir}`);
            console.log(`🔐 Default admin: username=admin, password=admin123`);
            console.log(`📊 Admin panel: http://localhost:${PORT}/admin.html`);
            console.log(`🗄️  Database: PostgreSQL`);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
};

startServer();

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down server...');
    try {
        await closePool();
        console.log('✅ Database connection closed');
    } catch (error) {
        console.error('Error closing database:', error);
    }
    process.exit(0);
});
