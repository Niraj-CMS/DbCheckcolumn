# Postman & cURL Integration - Complete Setup

## 🎉 What's New

Your Database Schema Comparator now includes complete **Postman** and **cURL** testing support!

---

## 📦 New Files Added

### 1. **postman_collection.json**
Complete Postman collection with:
- ✅ All API endpoints configured
- ✅ Sample requests and responses
- ✅ Automated test scripts
- ✅ Environment variables support

### 2. **API_TESTING_GUIDE.md**
Comprehensive testing guide with:
- ✅ cURL examples for all endpoints
- ✅ Postman usage instructions
- ✅ PowerShell examples for Windows
- ✅ Python integration examples
- ✅ Error handling examples

### 3. **TESTING.md**
Quick testing guide with:
- ✅ Step-by-step testing walkthrough
- ✅ Common testing scenarios
- ✅ Troubleshooting tips

### 4. **test-connection.js**
Database connection tester:
- ✅ Tests DEV database connection
- ✅ Tests UAT database connection (AWS RDS with SSL)
- ✅ Shows available tables
- ✅ Displays common tables between databases

---

## 🚀 How to Use

### Option 1: Using Postman (Recommended for GUI users)

**Step 1: Import Collection**
```bash
1. Open Postman
2. Click "Import" button
3. Select "postman_collection.json" from project folder
4. Collection will appear in your sidebar
```

**Step 2: Set Base URL**
- Variable `baseUrl` is already set to `http://localhost:3000`
- Change it if your server runs on a different port

**Step 3: Run Requests**
- Click on any request in the collection
- Click "Send" button
- View response with syntax highlighting

**All requests include:**
- ✅ Pre-configured headers
- ✅ Sample request bodies
- ✅ Automated tests (check Tests tab)
- ✅ Example responses

---

### Option 2: Using cURL (Recommended for CLI users)

#### Test Database Connections First
```bash
npm run test:db
```

#### Health Check
```bash
curl http://localhost:3000/api/health
```

#### Compare Single Table
```bash
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d '{"tableName": "users"}'
```

#### Compare Multiple Tables
```bash
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d '{"tableNames": ["users", "orders", "products"]}'
```

#### Get Schema
```bash
# From DEV database
curl http://localhost:3000/api/schema/dev/users

# From UAT database
curl http://localhost:3000/api/schema/uat/users
```

---

### Option 3: Using PowerShell (Windows)

#### Health Check
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/health"
```

#### Compare Tables
```powershell
$body = @{
    tableNames = @("users", "orders", "products")
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/compare/multiple" `
    -Method POST `
    -Body $body `
    -ContentType "application/json"
```

---

### Option 4: Using Batch Script

#### Compare Specific Tables (with beautiful colored output)
```bash
node batch-compare.js users orders products
```

#### Compare ALL Tables
```bash
npm run compare:all
```

---

## 🔧 Updated Configuration

### Database Configuration (src/config/database.js)

**Now includes AWS RDS SSL support:**
```javascript
// Automatically enables SSL for AWS RDS connections
ssl: process.env.UAT_DB_HOST && process.env.UAT_DB_HOST.includes('rds.amazonaws.com') 
  ? { rejectUnauthorized: false } 
  : false
```

**Your UAT Database:**
- Host: `nhai-uat-db.cwvolmdhozkv.ap-south-1.rds.amazonaws.com`
- Port: `5432`
- Database: `nhaidic`
- SSL: **Enabled automatically**
- Timeout: **10 seconds** (for remote connections)

---

## 📋 Available NPM Scripts

```bash
npm start              # Start the API server
npm run dev            # Start with auto-reload (nodemon)
npm test               # Run API tests
npm run test:db        # Test database connections
npm run compare        # Batch compare tables (CLI)
npm run compare:all    # Compare all tables automatically
```

---

## 📖 Postman Collection Details

### Included Requests

1. **Health Check** (GET)
   - Endpoint: `/api/health`
   - Tests: Status code, database connections

2. **Compare Single Table** (POST)
   - Endpoint: `/api/compare`
   - Body: `{"tableName": "users"}`
   - Tests: Response structure, schema validation

3. **Compare Multiple Tables** (POST)
   - Endpoint: `/api/compare/multiple`
   - Body: `{"tableNames": ["users", "orders", "products"]}`
   - Tests: Summary validation, results array

4. **Get DEV Schema** (GET)
   - Endpoint: `/api/schema/dev/:tableName`
   - Variable: `tableName` (default: "users")

5. **Get UAT Schema** (GET)
   - Endpoint: `/api/schema/uat/:tableName`
   - Variable: `tableName` (default: "users")

### Example Responses

Each request includes:
- ✅ Success response examples
- ✅ Error response examples
- ✅ Different scenarios (tables match, tables differ)

---

## 🧪 Test Results

### Automated Tests in Postman

When you run any request, tests automatically verify:
- HTTP status code (should be 200)
- Response structure (JSON format)
- Required fields exist
- Database connections are healthy
- Schema matching logic works correctly

**Example test output:**
```
✓ Status code is 200
✓ Response has success field
✓ Both databases are connected
✓ Response has summary
✓ All tables were compared
```

---

## 📊 Response Examples

### Health Check Response
```json
{
  "success": true,
  "message": "Server is running",
  "databases": {
    "dev": "Connected",
    "uat": "Connected"
  },
  "timestamp": "2026-03-08T10:30:00.000Z"
}
```

### Single Table Comparison (Match)
```json
{
  "success": true,
  "report": {
    "tableName": "users",
    "summary": {
      "schemasMatch": true,
      "totalDifferences": 0
    }
  }
}
```

### Single Table Comparison (Differences Found)
```json
{
  "success": true,
  "report": {
    "tableName": "users",
    "summary": {
      "schemasMatch": false,
      "totalDifferences": 5
    },
    "differences": {
      "columns": [/* column differences */],
      "foreignKeys": [/* foreign key differences */]
    }
  }
}
```

### Multiple Tables Comparison
```json
{
  "success": true,
  "summary": {
    "totalTables": 3,
    "tablesCompared": 3,
    "tablesWithDifferences": 1,
    "totalDifferences": 5,
    "allSchemasMatch": false
  },
  "results": [
    /* individual table reports */
  ]
}
```

---

## 🔍 Common Use Cases

### 1. Pre-Deployment Check
```bash
# Check critical tables before deploying
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d '{"tableNames": ["users", "orders", "transactions"]}'
```

### 2. Daily Schema Audit
```bash
# Compare all tables and save report
npm run compare:all > daily_report_$(date +%Y%m%d).txt
```

### 3. CI/CD Integration
```yaml
# GitHub Actions
- name: Schema Verification
  run: |
    npm start &
    sleep 5
    npm run compare:all
```

---

## 🛠️ Troubleshooting

### Postman: Request Failed

**Issue:** Request returns connection error

**Solution:**
1. Make sure server is running: `npm start`
2. Check base URL is correct: `http://localhost:3000`
3. Verify no firewall blocking port 3000

### cURL: Cannot Connect

**Issue:** `curl: (7) Failed to connect`

**Solution:**
```bash
# Test if server is running
curl http://localhost:3000

# If not, start it
npm start
```

### Database Connection Failed

**Issue:** UAT database timeout

**Solution:**
```bash
# Test connections first
npm run test:db

# Check AWS RDS:
# 1. Security group allows inbound port 5432
# 2. Instance is publicly accessible
# 3. Credentials in .env are correct
```

---

## 📚 Documentation Structure

```
DbCheckcolumn/
├── README.md                    # Main documentation
├── QUICKSTART.md               # 5-minute quick start
├── TESTING.md                  # Testing walkthrough
├── API_TESTING_GUIDE.md        # Complete cURL & Postman guide
├── EXAMPLES.md                 # Code examples (Python, Node, etc.)
├── postman_collection.json     # Postman collection
├── test-connection.js          # Database connection tester
└── batch-compare.js            # Batch comparison CLI tool
```

---

## ✅ Quick Checklist

Before you start testing:

- [ ] Install dependencies: `npm install`
- [ ] Configure `.env` file with database credentials
- [ ] Test connections: `npm run test:db`
- [ ] Start server: `npm start`
- [ ] Import Postman collection (or use cURL)
- [ ] Run your first comparison!

---

## 🎯 Next Steps

1. **Import Postman Collection**
   - File: `postman_collection.json`
   - All endpoints ready to test

2. **Test Database Connections**
   ```bash
   npm run test:db
   ```

3. **Start the Server**
   ```bash
   npm start
   ```

4. **Run Your First Comparison**
   - Using Postman: Click "Compare Single Table" → Send
   - Using cURL: See examples above
   - Using Script: `npm run compare:all`

---

## 📞 Support

For detailed examples and troubleshooting:
- **API Testing:** [API_TESTING_GUIDE.md](API_TESTING_GUIDE.md)
- **Quick Start:** [QUICKSTART.md](QUICKSTART.md)
- **Code Examples:** [EXAMPLES.md](EXAMPLES.md)

---

**Your API is now fully equipped for testing with Postman and cURL! 🚀**
