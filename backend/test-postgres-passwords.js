const { Client } = require('pg');

// Extended list of common PostgreSQL passwords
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
    'demo',       // Demo password
    '1234',       // Simple numeric
    'qwerty',     // Common keyboard pattern
    'letmein',    // Common password
    'welcome',    // Welcome password
    'changeme',   // Change me
    'default',    // Default
    'user',       // User
    'pass',       // Pass
    '123',        // Simple
    'abc123',     // Alpha numeric
    'password123', // Password with numbers
    'postgres123', // Postgres with numbers
    'admin123',   // Admin with numbers
    'root123'     // Root with numbers
];

async function testPostgresPasswords() {
    console.log('🔍 Testing PostgreSQL passwords...');
    console.log('This may take a moment...\n');

    let foundPassword = null;

    for (let i = 0; i < commonPasswords.length; i++) {
        const password = commonPasswords[i];
        const displayPassword = password === '' ? '(empty)' : `"${password}"`;
        
        process.stdout.write(`Testing ${i + 1}/${commonPasswords.length}: ${displayPassword}... `);

        const client = new Client({
            host: 'localhost',
            port: 5432,
            user: 'postgres',
            password: password,
            database: 'postgres',
            connectionTimeoutMillis: 3000
        });

        try {
            await client.connect();
            console.log('✅ SUCCESS!');
            console.log(`\n🎉 Password found: ${displayPassword}`);
            foundPassword = password;
            
            // Test if we can create our database
            try {
                await client.query('SELECT 1');
                console.log('✅ Database connection verified');
            } catch (err) {
                console.log('⚠️  Connection works but database access limited');
            }
            
            await client.end();
            break;
        } catch (error) {
            if (error.message.includes('password authentication failed')) {
                console.log('❌');
            } else if (error.message.includes('ECONNREFUSED')) {
                console.log('❌ (Connection refused)');
            } else if (error.message.includes('timeout')) {
                console.log('❌ (Timeout)');
            } else {
                console.log(`❌ (${error.message.substring(0, 30)}...)`);
            }
        }
    }

    if (foundPassword !== null) {
        console.log('\n📝 Next steps:');
        console.log('1. Update your .env file:');
        console.log(`   DB_PASSWORD=${foundPassword}`);
        console.log('\n2. Run the database setup:');
        console.log('   node setup-database.js');
        console.log('\n3. Start the server:');
        console.log('   npm start');
    } else {
        console.log('\n❌ No common passwords worked.');
        console.log('\n💡 Alternative solutions:');
        console.log('1. Check if you have pgAdmin installed and look for saved passwords');
        console.log('2. Try connecting with a different user (not postgres)');
        console.log('3. Reset the postgres user password');
        console.log('4. Use SQLite as a fallback: node fallback-sqlite.js');
        
        console.log('\n🔧 To reset password manually:');
        console.log('1. Open Command Prompt as Administrator');
        console.log('2. Navigate to: cd "C:\\Program Files\\PostgreSQL\\17\\bin"');
        console.log('3. Try: psql -U postgres -d postgres');
        console.log('4. If that works, run: ALTER USER postgres PASSWORD \'newpassword\';');
    }
}

// Run the test
testPostgresPasswords().catch(console.error);
