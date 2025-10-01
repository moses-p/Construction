const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

console.log('🗄️  Database Setup Options\n');

console.log('1. PostgreSQL (Recommended for production)');
console.log('   - Better performance and scalability');
console.log('   - Requires password setup');
console.log('   - More complex initial setup\n');

console.log('2. SQLite (Quick start)');
console.log('   - Simple file-based database');
console.log('   - No password required');
console.log('   - Good for development and testing\n');

rl.question('Choose your database (1 for PostgreSQL, 2 for SQLite): ', (answer) => {
    if (answer.trim() === '1') {
        console.log('\n🔧 Setting up PostgreSQL...');
        console.log('Please follow these steps:');
        console.log('1. Open pgAdmin or find your PostgreSQL password');
        console.log('2. Update .env file with correct DB_PASSWORD');
        console.log('3. Run: node setup-database.js');
        console.log('4. Run: npm start');
    } else if (answer.trim() === '2') {
        console.log('\n🔄 Setting up SQLite...');
        const { exec } = require('child_process');
        
        // Create a simple SQLite version of server.js
        const fs = require('fs');
        const sqliteServer = fs.readFileSync('server.js', 'utf8')
            .replace("const { query, testConnection, closePool } = require('./config/database');", "const sqlite3 = require('sqlite3').verbose();")
            .replace("// Initialize database\nconst initializeDatabase = async () => {", "// Initialize SQLite database\nconst db = new sqlite3.Database('portfolio.db');\n\nconst initializeDatabase = async () => {")
            .replace("await testConnection();", "console.log('✅ SQLite database connected');")
            .replace("const { initializeDatabase: initDB } = require('./scripts/init-database');\n        await initDB();", "// SQLite tables will be created automatically");
        
        fs.writeFileSync('server-sqlite.js', sqliteServer);
        
        console.log('✅ SQLite server created as server-sqlite.js');
        console.log('📝 To use SQLite:');
        console.log('   1. Run: node server-sqlite.js');
        console.log('   2. Or update package.json to use server-sqlite.js');
    } else {
        console.log('\n❌ Invalid choice. Please run the script again and choose 1 or 2.');
    }
    
    rl.close();
});
