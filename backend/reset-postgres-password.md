# PostgreSQL Password Reset Guide

## Option 1: Find Your PostgreSQL Password

### Check pgAdmin
1. Open **pgAdmin** (usually installed with PostgreSQL)
2. Look for saved connections or check if you can connect
3. The password might be saved there

### Check Windows Credential Manager
1. Press `Win + R`, type `control keymgr.dll`
2. Look for PostgreSQL entries
3. Check if password is stored there

## Option 2: Reset PostgreSQL Password

### Method 1: Using pgAdmin
1. Open **pgAdmin**
2. Connect to your PostgreSQL server (if possible)
3. Right-click on "Login/Group Roles" → "postgres"
4. Go to "Definition" tab
5. Set a new password
6. Click "Save"

### Method 2: Using Command Line (if you have access)
1. Open Command Prompt as Administrator
2. Navigate to PostgreSQL bin directory (usually):
   ```cmd
   cd "C:\Program Files\PostgreSQL\17\bin"
   ```
3. Connect to PostgreSQL:
   ```cmd
   psql -U postgres -d postgres
   ```
4. Reset password:
   ```sql
   ALTER USER postgres PASSWORD 'newpassword';
   \q
   ```

### Method 3: Edit pg_hba.conf (Temporary)
1. Find `pg_hba.conf` file (usually in PostgreSQL data directory)
2. Temporarily change authentication method:
   ```
   # Change this line:
   local   all             postgres                                md5
   # To this:
   local   all             postgres                                trust
   ```
3. Restart PostgreSQL service
4. Connect without password and reset it
5. Change back to `md5` and restart service

## Option 3: Create New Database User

### Using pgAdmin
1. Open pgAdmin
2. Right-click "Login/Group Roles"
3. Create new login role with password
4. Grant necessary permissions

### Using Command Line
```sql
CREATE USER construction_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE construction_portfolio TO construction_user;
```

## Option 4: Use Different Database

### SQLite Fallback
If you want to continue with SQLite temporarily:
1. Revert to SQLite version
2. Use the working SQLite setup
3. Migrate to PostgreSQL later

## Quick Test

After setting up the password, test with:
```bash
node setup-database.js
```

## Common Issues

### "SASL: SCRAM-SERVER-FIRST-MESSAGE"
- This means PostgreSQL is using SCRAM authentication
- You need the correct password
- Cannot use empty password

### "Connection refused"
- PostgreSQL service not running
- Check: `Get-Service -Name "*postgres*"`

### "Database does not exist"
- Run the setup script first
- It will create the database automatically
