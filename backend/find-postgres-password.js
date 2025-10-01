const { Client } = require('pg');

// Common PostgreSQL passwords to try
const commonPasswords = [
    '',           // Empty password
    'password',   // Default
    'postgres',   // Username as password
    'admin',      // Common admin password
    'root',       // Common root password
    '123456',     // Simple numeric
    'postgresql', // Full name
    'pgsql',      // Abbreviation
    'dbpass',     // Database password
    'secret',     // Common secret
    'test',       // Test password
    'demo'        // Demo password
];

async function findPostgresPassword() {
    console.log('🔍 Searching for PostgreSQL password...');
    console.log('Trying common passwords...\n');

    for (const password of commonPasswords) {
        const client = new Client({
            host: 'localhost',
            port: 5432,
            user: 'postgres',
            password: password,
            database: 'postgres',
            connectionTimeoutMillis: 2000
        });

        try {
            await client.connect();
            console.log(`✅ SUCCESS! Password found: "${password}"`);
            console.log('   You can now update your .env file with this password.');
            
            await client.end();
            return password;
        } catch (error) {
            if (error.message.includes('password authentication failed')) {
                console.log(`❌ Failed: "${password}"`);
            } else {
                console.log(`⚠️  Error with "${password}": ${error.message}`);
            }
        }
    }

    console.log('\n❌ No common passwords worked.');
    console.log('\n💡 You may need to:');
    console.log('   1. Check your PostgreSQL installation documentation');
    console.log('   2. Reset the postgres user password');
    console.log('   3. Check if PostgreSQL is configured for different authentication');
    console.log('\n🔧 To reset PostgreSQL password:');
    console.log('   1. Open pgAdmin or PostgreSQL command line');
    console.log('   2. Connect as superuser');
    console.log('   3. Run: ALTER USER postgres PASSWORD \'newpassword\';');
    
    return null;
}

// Run if called directly
if (require.main === module) {
    findPostgresPassword().then(password => {
        if (password !== null) {
            console.log(`\n📝 Update your .env file with:`);
            console.log(`DB_PASSWORD=${password}`);
        }
    });
}

module.exports = { findPostgresPassword };
