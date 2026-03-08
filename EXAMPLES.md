# Multiple Table Comparison - Examples

## Using the API Endpoint

### Compare Specific Tables

```bash
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d '{
    "tableNames": ["users", "orders", "products", "customers"]
  }'
```

### Example Response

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

## Using the Batch Comparison Script

### Compare Specific Tables

```bash
node batch-compare.js users orders products customers
```

### Compare All Tables

```bash
node batch-compare.js --all
```

### Using NPM Scripts

```bash
# Interactive mode - you'll be prompted for table names
npm run compare

# Compare all tables automatically
npm run compare:all
```

## Using in Node.js Code

```javascript
const http = require('http');

async function compareTables(tableNames) {
  const data = JSON.stringify({ tableNames });

  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/compare/multiple',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length,
    },
  };

  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';

      res.on('data', (chunk) => {
        body += chunk;
      });

      res.on('end', () => {
        resolve(JSON.parse(body));
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

// Usage
compareTables(['users', 'orders', 'products'])
  .then(result => {
    console.log('Comparison Summary:', result.summary);
    
    // Process results
    result.results.forEach(table => {
      if (!table.report.summary.schemasMatch) {
        console.log(`${table.tableName} has ${table.report.summary.totalDifferences} differences`);
      }
    });
  })
  .catch(error => {
    console.error('Error:', error);
  });
```

## Using with PowerShell (Windows)

```powershell
$body = @{
    tableNames = @("users", "orders", "products")
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:3000/api/compare/multiple" `
    -Method POST `
    -Body $body `
    -ContentType "application/json"

# Display summary
Write-Host "Total Tables: $($response.summary.totalTables)"
Write-Host "Tables with Differences: $($response.summary.tablesWithDifferences)"
Write-Host "Total Differences: $($response.summary.totalDifferences)"

# Show tables with differences
$response.results | Where-Object { 
    -not $_.report.summary.schemasMatch 
} | ForEach-Object {
    Write-Host "$($_.tableName): $($_.report.summary.totalDifferences) differences" -ForegroundColor Yellow
}
```

## Integration with Python

```python
import requests
import json

def compare_tables(table_names):
    url = "http://localhost:3000/api/compare/multiple"
    payload = {"tableNames": table_names}
    
    response = requests.post(url, json=payload)
    return response.json()

# Usage
tables = ["users", "orders", "products", "customers"]
result = compare_tables(tables)

print(f"Total Tables: {result['summary']['totalTables']}")
print(f"Tables with Differences: {result['summary']['tablesWithDifferences']}")
print(f"Total Differences: {result['summary']['totalDifferences']}")

# Show details for tables with differences
for table in result['results']:
    if not table['report']['summary']['schemasMatch']:
        print(f"\n{table['tableName']}: {table['report']['summary']['totalDifferences']} differences")
        
        # Show column differences
        if table['report']['differences']['columns']:
            print("  Column Differences:")
            for diff in table['report']['differences']['columns']:
                print(f"    - {diff['message']}")
```

## CI/CD Integration Examples

### GitHub Actions

```yaml
- name: Compare Database Schemas
  run: |
    curl -X POST http://localhost:3000/api/compare/multiple \
      -H "Content-Type: application/json" \
      -d '{"tableNames": ["users", "orders", "products"]}' | jq .

- name: Fail if differences found
  run: |
    RESULT=$(curl -s -X POST http://localhost:3000/api/compare/multiple \
      -H "Content-Type: application/json" \
      -d '{"tableNames": ["users", "orders", "products"]}')
    
    MATCH=$(echo $RESULT | jq -r '.summary.allSchemasMatch')
    
    if [ "$MATCH" != "true" ]; then
      echo "Schema differences detected!"
      exit 1
    fi
```

### GitLab CI

```yaml
test-schema:
  script:
    - npm start &
    - sleep 5
    - |
      RESULT=$(curl -s -X POST http://localhost:3000/api/compare/multiple \
        -H "Content-Type: application/json" \
        -d '{"tableNames": ["users", "orders", "products"]}')
      
      if [ $(echo $RESULT | jq -r '.summary.allSchemasMatch') != "true" ]; then
        echo "Schema differences found!"
        echo $RESULT | jq .
        exit 1
      fi
```

## Advanced Usage

### Compare with Custom Processing

```javascript
const fetch = require('node-fetch');

async function compareAndReport(tableNames) {
  const response = await fetch('http://localhost:3000/api/compare/multiple', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tableNames })
  });

  const data = await response.json();

  // Generate custom report
  const report = {
    timestamp: new Date().toISOString(),
    totalTables: data.summary.totalTables,
    critical: [],
    warnings: [],
    passed: []
  };

  data.results.forEach(table => {
    if (!table.success) {
      report.critical.push(table);
    } else if (table.report.summary.totalDifferences > 5) {
      report.critical.push(table);
    } else if (table.report.summary.totalDifferences > 0) {
      report.warnings.push(table);
    } else {
      report.passed.push(table);
    }
  });

  return report;
}

// Usage
compareAndReport(['users', 'orders', 'products'])
  .then(report => {
    console.log('Custom Report:', JSON.stringify(report, null, 2));
  });
```

---

**For more examples, see the main [README.md](README.md)**
