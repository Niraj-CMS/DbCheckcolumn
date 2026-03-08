# API Testing Guide - cURL & Postman

## Quick Reference

**Base URL:** `http://localhost:3000`

---

## 1. Health Check

### cURL
```bash
curl http://localhost:3000/api/health
```

### Postman
```
GET http://localhost:3000/api/health
```

**Response:**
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

---

## 2. Compare Single Table

### cURL
```bash
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d "{\"tableName\": \"users\"}"
```

### Windows PowerShell
```powershell
$body = @{
    tableName = "users"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/compare" `
    -Method POST `
    -Body $body `
    -ContentType "application/json"
```

### Postman
```
POST http://localhost:3000/api/compare
Content-Type: application/json

Body (raw JSON):
{
  "tableName": "users"
}
```

**Response:**
```json
{
  "success": true,
  "report": {
    "tableName": "users",
    "timestamp": "2026-03-08T10:30:00.000Z",
    "summary": {
      "devExists": true,
      "uatExists": true,
      "schemasMatch": true,
      "totalDifferences": 0
    },
    "differences": {
      "columns": [],
      "primaryKeys": [],
      "foreignKeys": [],
      "indexes": [],
      "constraints": []
    }
  }
}
```

---

## 3. Compare Multiple Tables

### cURL
```bash
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d "{\"tableNames\": [\"users\", \"orders\", \"products\", \"customers\"]}"
```

### cURL (Pretty Print with jq)
```bash
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d "{\"tableNames\": [\"users\", \"orders\", \"products\"]}" | jq .
```

### Windows PowerShell
```powershell
$body = @{
    tableNames = @("users", "orders", "products", "customers")
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:3000/api/compare/multiple" `
    -Method POST `
    -Body $body `
    -ContentType "application/json"

# Display summary
Write-Host "Total Tables: $($response.summary.totalTables)"
Write-Host "Tables with Differences: $($response.summary.tablesWithDifferences)"
Write-Host "All Match: $($response.summary.allSchemasMatch)"
```

### Postman
```
POST http://localhost:3000/api/compare/multiple
Content-Type: application/json

Body (raw JSON):
{
  "tableNames": ["users", "orders", "products", "customers"]
}
```

**Response:**
```json
{
  "success": true,
  "summary": {
    "totalTables": 4,
    "tablesCompared": 4,
    "tablesWithDifferences": 1,
    "totalDifferences": 5,
    "allSchemasMatch": false,
    "timestamp": "2026-03-08T10:30:00.000Z"
  },
  "results": [
    {
      "tableName": "users",
      "success": true,
      "report": {
        "summary": {
          "schemasMatch": false,
          "totalDifferences": 5
        }
      }
    },
    {
      "tableName": "orders",
      "success": true,
      "report": {
        "summary": {
          "schemasMatch": true,
          "totalDifferences": 0
        }
      }
    }
  ]
}
```

---

## 4. Get Schema from DEV Database

### cURL
```bash
curl http://localhost:3000/api/schema/dev/users
```

### Postman
```
GET http://localhost:3000/api/schema/dev/users
```

---

## 5. Get Schema from UAT Database

### cURL
```bash
curl http://localhost:3000/api/schema/uat/users
```

### Postman
```
GET http://localhost:3000/api/schema/uat/users
```

---

## Using Postman Collection

### Import Collection

1. Open Postman
2. Click **Import** button
3. Select `postman_collection.json` file
4. Collection will be imported with all endpoints

### Environment Variables

Set the `baseUrl` variable:
- **Local:** `http://localhost:3000`
- **Remote:** `http://your-server-ip:3000`

### Running Tests

Each request includes automated tests:
- ✅ Status code validation
- ✅ Response structure validation
- ✅ Database connection checks

---

## Common cURL Examples

### Check if specific tables exist and match
```bash
# Single table
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d '{"tableName": "users"}' | jq '.report.summary.schemasMatch'

# Multiple tables - get only summary
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d '{"tableNames": ["users", "orders", "products"]}' | jq '.summary'
```

### Save response to file
```bash
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d '{"tableNames": ["users", "orders", "products"]}' \
  -o comparison_report.json
```

### With authentication (if added)
```bash
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"tableName": "users"}'
```

---

## Batch Script Examples

### Linux/Mac (Bash)
```bash
#!/bin/bash

# Array of tables to compare
tables=("users" "orders" "products" "customers" "invoices")

# Convert to JSON array
json_array=$(printf '%s\n' "${tables[@]}" | jq -R . | jq -s .)

# Make API call
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d "{\"tableNames\": $json_array}" | jq .
```

### Windows (PowerShell)
```powershell
# Array of tables
$tables = @("users", "orders", "products", "customers", "invoices")

# Create request body
$body = @{
    tableNames = $tables
} | ConvertTo-Json

# Make API call
$response = Invoke-RestMethod -Uri "http://localhost:3000/api/compare/multiple" `
    -Method POST `
    -Body $body `
    -ContentType "application/json"

# Display results
Write-Host "`nComparison Summary:" -ForegroundColor Cyan
Write-Host "===================" -ForegroundColor Cyan
Write-Host "Total Tables: $($response.summary.totalTables)"
Write-Host "Tables with Differences: $($response.summary.tablesWithDifferences)" -ForegroundColor Yellow
Write-Host "All Schemas Match: $($response.summary.allSchemasMatch)" -ForegroundColor $(if($response.summary.allSchemasMatch){"Green"}else{"Red"})

# Show tables with differences
if ($response.summary.tablesWithDifferences -gt 0) {
    Write-Host "`nTables with differences:" -ForegroundColor Yellow
    $response.results | Where-Object { 
        -not $_.report.summary.schemasMatch 
    } | ForEach-Object {
        Write-Host "  - $($_.tableName): $($_.report.summary.totalDifferences) differences" -ForegroundColor Red
    }
}
```

---

## Environment-Specific Examples

### Development
```bash
export API_URL="http://localhost:3000"
curl -X POST $API_URL/api/compare \
  -H "Content-Type: application/json" \
  -d '{"tableName": "users"}'
```

### Production/Remote Server
```bash
export API_URL="http://your-server-ip:3000"
curl -X POST $API_URL/api/compare \
  -H "Content-Type: application/json" \
  -d '{"tableName": "users"}'
```

---

## Debugging

### Verbose cURL output
```bash
curl -v -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d '{"tableName": "users"}'
```

### Show only HTTP status
```bash
curl -s -o /dev/null -w "%{http_code}" \
  -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d '{"tableName": "users"}'
```

### Timing information
```bash
curl -w "@-" -o /dev/null -s \
  -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d '{"tableName": "users"}' <<'EOF'
    time_namelookup:  %{time_namelookup}\n
       time_connect:  %{time_connect}\n
    time_appconnect:  %{time_appconnect}\n
      time_redirect:  %{time_redirect}\n
   time_pretransfer:  %{time_pretransfer}\n
 time_starttransfer:  %{time_starttransfer}\n
                    ----------\n
         time_total:  %{time_total}\n
EOF
```

---

## Error Handling

### Handle errors in bash
```bash
response=$(curl -s -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d '{"tableName": "users"}')

if echo "$response" | jq -e '.success' > /dev/null 2>&1; then
  echo "Success!"
  echo "$response" | jq '.report.summary'
else
  echo "Error occurred:"
  echo "$response" | jq '.error, .message'
  exit 1
fi
```

### Handle errors in PowerShell
```powershell
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/compare" `
        -Method POST `
        -Body '{"tableName":"users"}' `
        -ContentType "application/json"
    
    if ($response.success) {
        Write-Host "Success!" -ForegroundColor Green
    }
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
```

---

## Summary of All Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Check server and database health |
| POST | `/api/compare` | Compare single table |
| POST | `/api/compare/multiple` | Compare multiple tables |
| GET | `/api/schema/dev/:tableName` | Get schema from DEV |
| GET | `/api/schema/uat/:tableName` | Get schema from UAT |

---

**For automated testing, use:** `npm test` or `node test-api.js`  
**For batch comparison, use:** `node batch-compare.js --all`
