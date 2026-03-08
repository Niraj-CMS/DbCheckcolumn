# 🚀 Quick Start - Testing the API

## Step 1: Test Database Connections (30 seconds)

Before starting the server, verify your database connections:

```bash
npm run test:db
```

This will:
- ✅ Test DEV database connection
- ✅ Test UAT database connection (AWS RDS)
- ✅ Show available tables
- ✅ Display common tables between DEV and UAT

**Expected Output:**
```
Database Connection Test
============================================================

Testing DEV Database Connection...
  Host: localhost:5432
  Database: dev_database
  User: postgres

✓ DEV Database Connected Successfully!
  Server Time: 2026-03-08 10:30:00
  PostgreSQL Version: PostgreSQL 14.x
  Tables Found: 12

Testing UAT Database Connection...
  Host: nhai-uat-db.cwvolmdhozkv.ap-south-1.rds.amazonaws.com:5432
  Database: nhaidic
  User: postgres
  SSL: Enabled

✓ UAT Database Connected Successfully!
  Server Time: 2026-03-08 10:30:00
  PostgreSQL Version: PostgreSQL 14.x
  Tables Found: 15

✓ All database connections successful!
You can now start the API server: npm start
```

---

## Step 2: Start the API Server

```bash
npm start
```

**Expected Output:**
```
╔══════════════════════════════════════════════════════╗
║   Database Schema Comparison API Server             ║
╚══════════════════════════════════════════════════════╝

🚀 Server running in development mode
🌐 Server URL: http://localhost:3000
📚 API Documentation: http://localhost:3000/api
💓 Health Check: http://localhost:3000/api/health

📝 Available Endpoints:
   POST   /api/compare
   POST   /api/compare/multiple
   GET    /api/schema/:database/:tableName
   GET    /api/health

✅ Connected to Development Database
✅ Connected to UAT Database
```

---

## Step 3: Test with cURL

### Test Health Check
```bash
curl http://localhost:3000/api/health
```

### Compare Single Table
```bash
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d "{\"tableName\": \"users\"}"
```

### Compare Multiple Tables
```bash
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d "{\"tableNames\": [\"users\", \"orders\", \"products\"]}"
```

---

## Step 4: Test with Postman

### Import Postman Collection

1. Open Postman
2. Click **Import**
3. Select `postman_collection.json` from project root
4. Collection "Database Schema Comparator API" will be added

### Run Requests

All endpoints are pre-configured with:
- ✅ Request headers
- ✅ Sample request bodies
- ✅ Automated tests
- ✅ Example responses

**Available Requests:**
1. Health Check
2. Compare Single Table
3. Compare Multiple Tables
4. Get DEV Schema
5. Get UAT Schema

---

## Step 5: Use Batch Comparison Script

### Compare Specific Tables
```bash
node batch-compare.js users orders products
```

### Compare ALL Tables
```bash
node batch-compare.js --all
```

Or using npm script:
```bash
npm run compare:all
```

**Output Features:**
- 🎨 Color-coded results (green = match, red = differences)
- 📊 Per-table breakdown
- 📈 Summary statistics
- ✅ Exit codes for CI/CD

---

## Testing Scenarios

### Scenario 1: Check if Tables Match
```bash
# Single table
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d "{\"tableName\": \"users\"}" | jq '.report.summary.schemasMatch'

# Multiple tables
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d "{\"tableNames\": [\"users\", \"orders\"]}" | jq '.summary.allSchemasMatch'
```

### Scenario 2: Get Difference Count
```bash
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d "{\"tableName\": \"users\"}" | jq '.report.summary.totalDifferences'
```

### Scenario 3: Save Report to File
```bash
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d "{\"tableNames\": [\"users\", \"orders\", \"products\"]}" \
  -o schema_report_$(date +%Y%m%d_%H%M%S).json
```

---

## PowerShell (Windows)

### Test Connection
```powershell
npm run test:db
```

### Health Check
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/health"
```

### Compare Tables
```powershell
$body = @{
    tableNames = @("users", "orders", "products")
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:3000/api/compare/multiple" `
    -Method POST `
    -Body $body `
    -ContentType "application/json"

Write-Host "Total Differences: $($response.summary.totalDifferences)"
```

---

## Troubleshooting

### Issue: UAT Database Connection Timeout

**Symptoms:**
```
✗ UAT Database Connection Failed!
  Error: timeout expired
```

**Solutions:**
1. Check AWS RDS security group allows inbound on port 5432
2. Verify RDS instance is publicly accessible
3. Check VPC and subnet settings
4. Verify credentials in `.env` file

### Issue: "ECONNREFUSED" on localhost

**Solution:**
Make sure PostgreSQL is running:
```bash
# Check PostgreSQL status
pg_isready

# Start PostgreSQL (if needed)
# Linux/Mac: sudo service postgresql start
# Windows: Start PostgreSQL service
```

### Issue: Table Not Found

**Solution:**
1. Verify table exists in the database
2. Check table is in 'public' schema
3. Ensure correct database name in `.env`

---

## Next Steps

1. ✅ Test database connections
2. ✅ Start the server
3. ✅ Test with cURL or Postman
4. ✅ Compare your actual tables
5. ✅ Integrate into CI/CD pipeline

---

## Documentation Files

- 📖 **README.md** - Complete documentation
- 🚀 **QUICKSTART.md** - 5-minute setup guide
- 🧪 **API_TESTING_GUIDE.md** - Detailed cURL and Postman examples
- 📝 **EXAMPLES.md** - Code examples in multiple languages
- 📦 **postman_collection.json** - Postman collection file

---

**Total testing time: ~2 minutes** ⚡

For detailed API documentation, see [API_TESTING_GUIDE.md](API_TESTING_GUIDE.md)
