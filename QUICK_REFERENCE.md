# API Quick Reference Card

## 🚀 Getting Started (30 seconds)

```bash
# 1. Test database connections
npm run test:db

# 2. Start server
npm start

# 3. Test health
curl http://localhost:3000/api/health
```

---

## 📋 All Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/compare` | Compare single table |
| POST | `/api/compare/multiple` | Compare multiple tables |
| GET | `/api/schema/dev/:table` | Get DEV schema |
| GET | `/api/schema/uat/:table` | Get UAT schema |

---

## 💻 cURL Commands

### Health Check
```bash
curl http://localhost:3000/api/health
```

### Compare Single Table
```bash
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d '{"tableName": "users"}'
```

### Compare Multiple Tables
```bash
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d '{"tableNames": ["users", "orders", "products"]}'
```

### Get Schema
```bash
# DEV
curl http://localhost:3000/api/schema/dev/users

# UAT
curl http://localhost:3000/api/schema/uat/users
```

---

## 🪟 PowerShell Commands

### Health Check
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/health"
```

### Compare Tables
```powershell
$body = '{"tableNames": ["users", "orders"]}' 
Invoke-RestMethod -Uri "http://localhost:3000/api/compare/multiple" `
    -Method POST -Body $body -ContentType "application/json"
```

---

## 🎨 Batch Scripts

### Compare Specific Tables
```bash
node batch-compare.js users orders products
```

### Compare All Tables
```bash
npm run compare:all
```

---

## 🧪 NPM Scripts

```bash
npm start              # Start server
npm run dev            # Start with auto-reload
npm test               # Run API tests
npm run test:db        # Test database connections
npm run compare        # Batch compare
npm run compare:all    # Compare all tables
```

---

## 📦 Postman

1. Import: `postman_collection.json`
2. Set baseUrl: `http://localhost:3000`
3. Run requests with built-in tests

---

## 🔧 Environment File (.env)

```env
# Server
PORT=3000

# DEV Database
DEV_DB_HOST=localhost
DEV_DB_PORT=5432
DEV_DB_NAME=dev_database
DEV_DB_USER=postgres
DEV_DB_PASSWORD=your_password

# UAT Database (AWS RDS)
UAT_DB_HOST=nhai-uat-db.cwvolmdhozkv.ap-south-1.rds.amazonaws.com
UAT_DB_PORT=5432
UAT_DB_NAME=nhaidic
UAT_DB_USER=postgres
UAT_DB_PASSWORD=your_password
```

---

## 📊 Response Format

### Success
```json
{
  "success": true,
  "report": {
    "summary": {
      "schemasMatch": true,
      "totalDifferences": 0
    }
  }
}
```

### Differences Found
```json
{
  "success": true,
  "report": {
    "summary": {
      "schemasMatch": false,
      "totalDifferences": 5
    },
    "differences": {
      "columns": [...],
      "foreignKeys": [...],
      "indexes": [...],
      "constraints": [...]
    }
  }
}
```

---

## 🐛 Quick Troubleshooting

| Issue | Solution |
|-------|----------|
| Connection refused | `npm start` to start server |
| DB timeout | `npm run test:db` to verify |
| Table not found | Check table exists in 'public' schema |
| Port in use | Change PORT in `.env` |

---

## 📚 Documentation

- 📖 [README.md](README.md) - Full documentation
- 🚀 [QUICKSTART.md](QUICKSTART.md) - 5-min setup
- 🧪 [TESTING.md](TESTING.md) - Testing guide
- 📖 [API_TESTING_GUIDE.md](API_TESTING_GUIDE.md) - Complete API guide
- 🔧 [POSTMAN_CURL_SETUP.md](POSTMAN_CURL_SETUP.md) - Postman & cURL setup
- 📝 [EXAMPLES.md](EXAMPLES.md) - Code examples

---

**Print this card for quick reference!** 🎯
