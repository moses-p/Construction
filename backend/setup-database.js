const { Client } = require('pg');
require('dotenv').config();

// Database setup script
async function setupDatabase() {
    console.log('🔧 Setting up PostgreSQL database...');
    
    // First, try to connect to the default 'postgres' database
    const client = new Client({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'password',
        database: 'postgres' // Connect to default database first
    });

    try {
        await client.connect();
        console.log('✅ Connected to PostgreSQL server');

        // Check if our database exists
        const dbCheck = await client.query(
            "SELECT 1 FROM pg_database WHERE datname = $1",
            [process.env.DB_NAME || 'construction_portfolio']
        );

        if (dbCheck.rows.length === 0) {
            console.log('📁 Creating database...');
            await client.query(
                `CREATE DATABASE "${process.env.DB_NAME || 'construction_portfolio'}"`
            );
            console.log('✅ Database created successfully');
        } else {
            console.log('ℹ️  Database already exists');
        }

        await client.end();

        // Now connect to our specific database
        const appClient = new Client({
            host: process.env.DB_HOST || 'localhost',
            port: process.env.DB_PORT || 5432,
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD || 'password',
            database: process.env.DB_NAME || 'construction_portfolio'
        });

        await appClient.connect();
        console.log('✅ Connected to application database');

        // Create tables
        console.log('📋 Creating tables...');
        
        // Admin users table
        await appClient.query(`
            CREATE TABLE IF NOT EXISTS admin_users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_login TIMESTAMP
            )
        `);

        // Portfolio images table
        await appClient.query(`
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

        // Create indexes
        await appClient.query(`
            CREATE INDEX IF NOT EXISTS idx_portfolio_category ON portfolio_images(category);
        `);
        
        await appClient.query(`
            CREATE INDEX IF NOT EXISTS idx_portfolio_active ON portfolio_images(is_active);
        `);
        
        await appClient.query(`
            CREATE INDEX IF NOT EXISTS idx_portfolio_upload_date ON portfolio_images(upload_date);
        `);

        // Create trigger function
        await appClient.query(`
            CREATE OR REPLACE FUNCTION update_updated_at_column()
            RETURNS TRIGGER AS $$
            BEGIN
                NEW.updated_at = CURRENT_TIMESTAMP;
                RETURN NEW;
            END;
            $$ language 'plpgsql';
        `);

        // Create trigger
        await appClient.query(`
            DROP TRIGGER IF EXISTS update_portfolio_images_updated_at ON portfolio_images;
            CREATE TRIGGER update_portfolio_images_updated_at
                BEFORE UPDATE ON portfolio_images
                FOR EACH ROW
                EXECUTE FUNCTION update_updated_at_column();
        `);

        console.log('✅ Tables created successfully');

        // Check if admin user exists
        const adminCheck = await appClient.query(
            "SELECT COUNT(*) as count FROM admin_users WHERE username = $1",
            ['admin']
        );

        if (parseInt(adminCheck.rows[0].count) === 0) {
            console.log('👤 Creating default admin user...');
            const bcrypt = require('bcryptjs');
            const defaultPassword = bcrypt.hashSync('admin123', 10);
            
            await appClient.query(
                'INSERT INTO admin_users (username, password_hash, email) VALUES ($1, $2, $3)',
                ['admin', defaultPassword, 'admin@construction.com']
            );
            console.log('✅ Default admin user created: username=admin, password=admin123');
        } else {
            console.log('ℹ️  Admin user already exists');
        }

        await appClient.end();
        console.log('🎉 Database setup completed successfully!');
        
    } catch (error) {
        console.error('❌ Database setup failed:', error.message);
        
        if (error.message.includes('password authentication failed')) {
            console.log('\n💡 Password authentication failed. Please check your PostgreSQL password.');
            console.log('   Try these common default passwords:');
            console.log('   - password');
            console.log('   - postgres');
            console.log('   - admin');
            console.log('   - (empty password)');
            console.log('\n   Or update the DB_PASSWORD in your .env file');
        } else if (error.message.includes('ECONNREFUSED')) {
            console.log('\n💡 Connection refused. Make sure PostgreSQL is running.');
            console.log('   Check if the service is running: Get-Service -Name "*postgres*"');
        }
        
        process.exit(1);
    }
}

// Run if called directly
if (require.main === module) {
    setupDatabase();
}

module.exports = { setupDatabase };
