# Quick Start Guide

## Database Schema Comparison Tool - Quick Setup

### 1. Prerequisites Check
Make sure you have:
- ✅ Node.js installed (v14+)
- ✅ PostgreSQL installed (v12+)
- ✅ Access to both DEV and UAT databases

### 2. Installation (1 minute)

```bash
# Install dependencies
npm install
```

### 3. Database Setup (Optional - for testing)

If you want to test with sample data:

**Step 1: Create test databases**
```bash
# Connect to PostgreSQL
psql -U postgres

# Create databases
CREATE DATABASE dev_database;
CREATE DATABASE uat_database;
```

**Step 2: Setup DEV database**
```bash
psql -U postgres -d dev_database -f sample_schema.sql
```

**Step 3: Setup UAT database with differences**
```bash
psql -U postgres -d uat_database -f sample_schema.sql
psql -U postgres -d uat_database -f sample_differences.sql
```

### 4. Configuration (2 minutes)

Edit `.env` file with your database credentials:

```env
# Development Database
DEV_DB_HOST=localhost
DEV_DB_PORT=5432
DEV_DB_NAME=dev_database
DEV_DB_USER=postgres
DEV_DB_PASSWORD=your_dev_password

# UAT Database
UAT_DB_HOST=localhost
UAT_DB_PORT=5432
UAT_DB_NAME=uat_database
UAT_DB_USER=postgres
UAT_DB_PASSWORD=your_uat_password
```

### 5. Start Server (10 seconds)

```bash
npm start
```

You should see:
```
╔══════════════════════════════════════════════════════╗
║   Database Schema Comparison API Server             ║
╚══════════════════════════════════════════════════════╝

🚀 Server running in development mode
🌐 Server URL: http://localhost:3000
✅ Connected to Development Database
✅ Connected to UAT Database
```

### 6. Test the API (30 seconds)

**Option A: Using cURL**
```bash
# Check server health
curl http://localhost:3000/api/health

# Compare a single table
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d "{\"tableName\": \"users\"}"

# Compare multiple tables at once
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d "{\"tableNames\": [\"users\", \"orders\", \"products\"]}"
```

**Option B: Use batch comparison script**
```bash
# Compare specific tables with detailed output
node batch-compare.js users orders products

# Compare ALL tables in the database
node batch-compare.js --all
```

**Option C: Run automated tests**
```bash
node test-api.js
```

**Option D: Open in browser**
```
http://localhost:3000
```

### 7. Common Usage Examples

### 7. Common Usage Examples

**Compare a single table:**
```bash
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d "{\"tableName\": \"your_table_name\"}"
```

**Compare multiple tables:**
```bash
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d "{\"tableNames\": [\"users\", \"orders\", \"products\"]}"
```

**Batch comparison with detailed report:**
```bash
# Compare specific tables
node batch-compare.js users orders products

# Compare ALL tables
node batch-compare.js --all
```

**Get schema from DEV:**
```bash
curl http://localhost:3000/api/schema/dev/your_table_name
```

**Get schema from UAT:**
```bash
curl http://localhost:3000/api/schema/uat/your_table_name
```

## Troubleshooting

### Issue: "Cannot connect to database"
**Solution:**
1. Check PostgreSQL is running: `pg_isready`
2. Verify credentials in `.env` file
3. Test connection: `psql -U postgres -d dev_database`

### Issue: "Table does not exist"
**Solution:**
1. Verify table exists: `SELECT * FROM information_schema.tables WHERE table_name='your_table';`
2. Check table is in 'public' schema
3. Ensure correct database name in `.env`

### Issue: "Port 3000 already in use"
**Solution:**
Change port in `.env` file:
```env
PORT=3001
```

## Next Steps

1. ✅ Compare your actual tables
2. ✅ Integrate into your CI/CD pipeline
3. ✅ Set up automated schema checks
4. ✅ Create reports for your team

## Support

- 📖 Full documentation: See `README.md`
- 🐛 Issues: Create an issue in the repository
- 💡 Questions: Check the README troubleshooting section

---

**Total setup time: ~5 minutes** ⚡
