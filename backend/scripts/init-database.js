const { query, testConnection, closePool } = require('../config/database');
const bcrypt = require('bcryptjs');

// Database schema
const createTables = async () => {
    try {
        console.log('Creating database tables...');

        // Create admin_users table
        await query(`
            CREATE TABLE IF NOT EXISTS admin_users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_login TIMESTAMP
            )
        `);

        // Create portfolio_images table
        await query(`
            CREATE TABLE IF NOT EXISTS portfolio_images (
                id SERIAL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                location VARCHAR(255) NOT NULL,
                category VARCHAR(50) NOT NULL CHECK (category IN ('construction', 'renovation', 'interior')),
                description TEXT,
                filename VARCHAR(255) NOT NULL,
                original_filename VARCHAR(255) NOT NULL,
                file_size INTEGER,
                mime_type VARCHAR(100),
                width INTEGER,
                height INTEGER,
                upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                is_active BOOLEAN DEFAULT TRUE
            )
        `);

        // Create indexes for better performance
        await query(`
            CREATE INDEX IF NOT EXISTS idx_portfolio_category ON portfolio_images(category);
        `);
        
        await query(`
            CREATE INDEX IF NOT EXISTS idx_portfolio_active ON portfolio_images(is_active);
        `);
        
        await query(`
            CREATE INDEX IF NOT EXISTS idx_portfolio_upload_date ON portfolio_images(upload_date);
        `);

        // Create updated_at trigger function
        await query(`
            CREATE OR REPLACE FUNCTION update_updated_at_column()
            RETURNS TRIGGER AS $$
            BEGIN
                NEW.updated_at = CURRENT_TIMESTAMP;
                RETURN NEW;
            END;
            $$ language 'plpgsql';
        `);

        // Create trigger for portfolio_images
        await query(`
            DROP TRIGGER IF EXISTS update_portfolio_images_updated_at ON portfolio_images;
            CREATE TRIGGER update_portfolio_images_updated_at
                BEFORE UPDATE ON portfolio_images
                FOR EACH ROW
                EXECUTE FUNCTION update_updated_at_column();
        `);

        console.log('✅ Database tables created successfully');
    } catch (error) {
        console.error('❌ Error creating tables:', error);
        throw error;
    }
};

// Create default admin user
const createDefaultAdmin = async () => {
    try {
        // Check if admin user already exists
        const result = await query('SELECT COUNT(*) as count FROM admin_users WHERE username = $1', ['admin']);
        
        if (parseInt(result.rows[0].count) === 0) {
            const defaultPassword = bcrypt.hashSync('admin123', 10);
            await query(
                'INSERT INTO admin_users (username, password_hash, email) VALUES ($1, $2, $3)',
                ['admin', defaultPassword, 'admin@construction.com']
            );
            console.log('✅ Default admin user created: username=admin, password=admin123');
        } else {
            console.log('ℹ️  Admin user already exists');
        }
    } catch (error) {
        console.error('❌ Error creating default admin:', error);
        throw error;
    }
};

// Main initialization function
const initializeDatabase = async () => {
    try {
        console.log('🚀 Initializing PostgreSQL database...');
        
        // Test connection
        const connected = await testConnection();
        if (!connected) {
            process.exit(1);
        }

        // Create tables
        await createTables();

        // Create default admin
        await createDefaultAdmin();

        console.log('🎉 Database initialization completed successfully!');
        
    } catch (error) {
        console.error('💥 Database initialization failed:', error);
        process.exit(1);
    } finally {
        await closePool();
    }
};

// Run if called directly
if (require.main === module) {
    initializeDatabase();
}

module.exports = {
    initializeDatabase,
    createTables,
    createDefaultAdmin
};
