# PostgreSQL Setup Guide

## Quick Setup for Windows

### 1. Install PostgreSQL
1. Download PostgreSQL from: https://www.postgresql.org/download/windows/
2. Run the installer and follow the setup wizard
3. Remember the password you set for the `postgres` user
4. Make sure to install pgAdmin (optional but helpful)

### 2. Create Database
Open Command Prompt or PowerShell as Administrator and run:
```bash
# Connect to PostgreSQL
psql -U postgres

# Create the database
CREATE DATABASE construction_portfolio;

# Exit psql
\q
```

### 3. Configure Environment
1. Copy the example environment file:
   ```bash
   copy env.example .env
   ```

2. Edit `.env` file with your PostgreSQL credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=construction_portfolio
   DB_USER=postgres
   DB_PASSWORD=your_postgres_password
   ```

### 4. Initialize Database
```bash
npm run init-db
```

### 5. Start the Server
```bash
npm start
```

## Alternative: Using Docker

If you prefer Docker, you can run PostgreSQL in a container:

```bash
# Run PostgreSQL in Docker
docker run --name construction-postgres \
  -e POSTGRES_DB=construction_portfolio \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 \
  -d postgres:13

# Then update your .env file:
# DB_HOST=localhost
# DB_PORT=5432
# DB_NAME=construction_portfolio
# DB_USER=postgres
# DB_PASSWORD=password
```

## Troubleshooting

### Connection Issues
- Make sure PostgreSQL service is running
- Check if port 5432 is available
- Verify your credentials in `.env` file

### Permission Issues
- Run Command Prompt as Administrator
- Check if PostgreSQL user has proper permissions

### Database Already Exists
If you get "database already exists" error:
```bash
psql -U postgres -c "DROP DATABASE IF EXISTS construction_portfolio;"
psql -U postgres -c "CREATE DATABASE construction_portfolio;"
```

## Verification
After setup, you should see:
```
✅ PostgreSQL database connected successfully
✅ Database tables created successfully
✅ Default admin user created: username=admin, password=admin123
🎉 Database initialization completed successfully!
```
