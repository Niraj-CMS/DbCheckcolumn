# Database Schema Comparison Tool

A Node.js Express application that compares PostgreSQL database table schemas between Development and UAT environments. This tool helps identify differences in table structures, columns, data types, primary keys, foreign keys, indexes, and constraints.

## 📚 Quick Links

- 🚀 **[Quick Start Guide](QUICKSTART.md)** - Get started in 5 minutes
- 🧪 **[Testing Guide](TESTING.md)** - Test the API with cURL and Postman
- 📖 **[API Testing Guide](API_TESTING_GUIDE.md)** - Complete cURL and Postman examples
- 📝 **[Examples](EXAMPLES.md)** - Code examples in multiple languages
- 📦 **[Postman Collection](postman_collection.json)** - Import into Postman

## Features

✅ **Table Structure Comparison**
- Compare complete table schemas between DEV and UAT databases
- Detect missing tables in either environment

✅ **Column Analysis**
- Compare column names, data types, and properties
- Identify missing columns in either database
- Detect differences in:
  - Data types (varchar, integer, etc.)
  - Column lengths
  - Numeric precision and scale
  - NULL constraints
  - Default values

✅ **Primary Key Verification**
- Compare primary key definitions
- Identify differences in primary key columns

✅ **Foreign Key Validation**
- Compare foreign key relationships
- Check ON UPDATE and ON DELETE rules
- Identify missing or different foreign key constraints

✅ **Index Comparison**
- Compare indexes between databases
- Check for missing indexes

✅ **Constraint Checking**
- Verify CHECK constraints
- Compare UNIQUE constraints
- Identify any constraint differences

✅ **Detailed Reporting**
- Generate comprehensive JSON reports
- Clear identification of all differences
- Timestamp and summary information

## Project Structure

```
DbCheckcolumn/
├── server.js                          # Application entry point
├── package.json                       # Node.js dependencies
├── .env                              # Environment variables (not in git)
├── .env.example                      # Example environment configuration
├── .gitignore                        # Git ignore rules
├── README.md                         # This file
└── src/
    ├── app.js                        # Express application setup
    ├── config/
    │   └── database.js               # Database connection configuration
    ├── controllers/
    │   └── comparisonController.js   # Request handlers
    ├── routes/
    │   └── index.js                  # API route definitions
    └── services/
        ├── schemaService.js          # Database schema fetching logic
        └── comparisonService.js      # Schema comparison logic
```

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- Access to both Development and UAT databases
- npm or yarn package manager

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd DbCheckcolumn
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Copy `.env.example` to `.env` and update with your database credentials:
   ```bash
   cp .env.example .env
   ```

   Edit `.env` file:
   ```env
   # Server Configuration
   PORT=3000
   NODE_ENV=development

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

## Usage

### Start the Server

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will start on `http://localhost:3000` (or the port specified in `.env`)

### API Endpoints

#### 1. Health Check
```http
GET /api/health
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

#### 2. Compare Table Schema
```http
POST /api/compare
Content-Type: application/json

{
  "tableName": "users"
}
```

**Response (No Differences):**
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

**Response (With Differences):**
```json
{
  "success": true,
  "report": {
    "tableName": "users",
    "timestamp": "2026-03-08T10:30:00.000Z",
    "summary": {
      "devExists": true,
      "uatExists": true,
      "schemasMatch": false,
      "totalDifferences": 3
    },
    "differences": {
      "columns": [
        {
          "type": "COLUMN_DIFFERENCE",
          "columnName": "email",
          "devColumn": {
            "name": "email",
            "dataType": "character varying",
            "maxLength": 255,
            "isNullable": false
          },
          "uatColumn": {
            "name": "email",
            "dataType": "character varying",
            "maxLength": 100,
            "isNullable": false
          },
          "differences": [
            "Max length (DEV: 255, UAT: 100)"
          ],
          "message": "Column 'email' has differences: Max length (DEV: 255, UAT: 100)"
        }
      ],
      "primaryKeys": [],
      "foreignKeys": [
        {
          "type": "FOREIGN_KEY_MISSING_IN_UAT",
          "devForeignKey": {
            "constraintName": "fk_user_role",
            "columnName": "role_id",
            "foreignTableName": "roles",
            "foreignColumnName": "id"
          },
          "uatForeignKey": null,
          "message": "Foreign key 'fk_user_role' exists in DEV but not in UAT"
        }
      ],
      "indexes": [],
      "constraints": []
    }
  }
}
```

#### 3. Compare Multiple Tables (Batch Comparison)
```http
POST /api/compare/multiple
Content-Type: application/json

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
        "tableName": "users",
        "timestamp": "2026-03-08T10:30:00.000Z",
        "summary": {
          "devExists": true,
          "uatExists": true,
          "schemasMatch": false,
          "totalDifferences": 5
        },
        "differences": {
          "columns": [...],
          "primaryKeys": [],
          "foreignKeys": [...],
          "indexes": [],
          "constraints": []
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
    },
    {
      "tableName": "products",
      "success": true,
      "report": {
        "summary": {
          "schemasMatch": true,
          "totalDifferences": 0
        }
      }
    },
    {
      "tableName": "customers",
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

#### 4. Get Schema for Specific Database
```http
GET /api/schema/:database/:tableName
```

**Parameters:**
- `database`: Either `dev` or `uat`
- `tableName`: Name of the table

**Example:**
```http
GET /api/schema/dev/users
```

**Response:**
```json
{
  "success": true,
  "database": "DEV",
  "schema": {
    "exists": true,
    "tableName": "users",
    "columns": [...],
    "primaryKeys": [...],
    "foreignKeys": [...],
    "indexes": [...],
    "constraints": [...]
  }
}
```

## Testing with cURL

### Health Check
```bash
curl http://localhost:3000/api/health
```

### Compare Tables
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

### Get Schema
```bash
curl http://localhost:3000/api/schema/dev/users
```

## Batch Comparison Script

For comparing multiple tables with detailed reporting, use the batch comparison script:

```bash
# Compare specific tables
node batch-compare.js users orders products customers

# Compare all tables in the database
node batch-compare.js --all
```

The script will:
- Compare all specified tables
- Show detailed differences for each table
- Provide a summary report
- Use color-coded output for easy reading
- Exit with code 0 if all match, 1 if differences found (useful for CI/CD)

**Example Output:**
```
╔════════════════════════════════════════════════════════╗
║   Batch Table Schema Comparison                        ║
╚════════════════════════════════════════════════════════╝

Comparing 3 table(s)...
Tables: users, orders, products

Table: users
────────────────────────────────────────────────────────
  Found 5 difference(s)

  Column Differences (2):
    ● Column 'email' has differences: Max length (DEV: 255, UAT: 100)
    ● Column 'phone_number' exists in UAT but not in DEV

  Foreign Key Differences (1):
    ● Foreign key 'fk_user_role' exists in DEV but not in UAT

═══════════════════════════════════════════════════════
COMPARISON SUMMARY
═══════════════════════════════════════════════════════

Total Tables Compared: 3
Tables with Differences: 1
Tables Matching: 2
Total Differences Found: 5

✗ Schema differences detected

Tables with differences:
  ● users (5 differences)
```

## Testing with cURL

### Health Check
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

### Get Schema
```bash
curl http://localhost:3000/api/schema/dev/users
```

## Testing with Postman

1. Import the base URL: `http://localhost:3000`

2. **Health Check**
   - Method: GET
   - URL: `{{baseUrl}}/api/health`

3. **Compare Table**
   - Method: POST
   - URL: `{{baseUrl}}/api/compare`
   - Body (JSON):
     ```json
     {
       "tableName": "users"
     }
     ```

4. **Compare Multiple Tables**
   - Method: POST
   - URL: `{{baseUrl}}/api/compare/multiple`
   - Body (JSON):
     ```json
     {
       "tableNames": ["users", "orders", "products", "customers"]
     }
     ```

5. **Get Schema**
   - Method: GET
   - URL: `{{baseUrl}}/api/schema/dev/users`

## Error Handling

The API returns appropriate HTTP status codes and error messages:

- **400 Bad Request**: Invalid input or missing parameters
- **404 Not Found**: Endpoint does not exist
- **500 Internal Server Error**: Server or database errors
- **503 Service Unavailable**: Database connection issues

**Example Error Response:**
```json
{
  "success": false,
  "error": "Invalid table name format",
  "message": "Table name can only contain letters, numbers, and underscores"
}
```

## Comparison Details

### What Gets Compared

1. **Columns**
   - Column existence
   - Data types
   - Character maximum length
   - Numeric precision and scale
   - NULL constraints
   - Default values
   - Column positions

2. **Primary Keys**
   - Primary key columns
   - Constraint names

3. **Foreign Keys**
   - Foreign key relationships
   - Referenced tables and columns
   - ON UPDATE rules
   - ON DELETE rules

4. **Indexes**
   - Index names
   - Index types
   - Indexed columns
   - Unique constraints

5. **Constraints**
   - CHECK constraints
   - UNIQUE constraints
   - Constraint definitions

## Common Use Cases

### 1. Pre-Deployment Verification (Single Table)
```bash
# Check if UAT matches the latest DEV schema before deploying
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d "{\"tableName\": \"orders\"}"
```

### 2. Batch Comparison (Multiple Tables)
**Option A: Using the API directly**
```bash
# Compare multiple critical tables at once
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d "{\"tableNames\": [\"users\", \"orders\", \"products\", \"customers\"]}"
```

**Option B: Using the batch comparison script**
```bash
# Compare specific tables with detailed reporting
node batch-compare.js users orders products customers

# Compare ALL tables in the database
node batch-compare.js --all
```

### 3. Legacy Bash Script (Sequential Comparison)
If you prefer bash scripts, you can still check tables individually:
```bash
#!/bin/bash
tables=("users" "orders" "products" "customers")

for table in "${tables[@]}"
do
  echo "Checking $table..."
  curl -X POST http://localhost:3000/api/compare \
    -H "Content-Type: application/json" \
    -d "{\"tableName\": \"$table\"}"
  echo ""
done
```

### 4. Integration with CI/CD

**GitHub Actions Example:**
```yaml
name: Database Schema Verification

on:
  pull_request:
    branches: [ main ]

jobs:
  verify-schema:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '16'
      
      - name: Install dependencies
        run: npm install
      
      - name: Start API Server
        run: npm start &
        
      - name: Wait for server
        run: sleep 5
      
      - name: Compare all tables
        run: node batch-compare.js --all
        
      - name: Stop server
        run: pkill -f "node server.js"
```

**Jenkins Pipeline Example:**
```groovy
pipeline {
    agent any
    
    stages {
        stage('Schema Comparison') {
            steps {
                sh 'npm install'
                sh 'npm start &'
                sh 'sleep 5'
                sh 'node batch-compare.js users orders products customers'
            }
        }
    }
    
    post {
        always {
            sh 'pkill -f "node server.js"'
        }
    }
}
```

### 5. Scheduled Reports (Cron Job)
Run daily schema comparisons and send reports:
```bash
# Add to crontab (crontab -e)
0 9 * * * cd /path/to/DbCheckcolumn && node batch-compare.js --all > daily_report.txt 2>&1
```

## Development

### File Structure Explanation

- **`server.js`**: Entry point, starts the Express server
- **`src/app.js`**: Express application configuration and middleware
- **`src/config/database.js`**: PostgreSQL connection pools for DEV and UAT
- **`src/controllers/comparisonController.js`**: HTTP request handlers
- **`src/routes/index.js`**: API route definitions
- **`src/services/schemaService.js`**: Fetches schema information from PostgreSQL
- **`src/services/comparisonService.js`**: Compares schemas and generates reports

### Adding New Features

To add new comparison features:

1. Add schema fetching logic in `schemaService.js`
2. Add comparison logic in `comparisonService.js`
3. Update the report structure in both services

## Security Considerations

- Store database credentials in `.env` file (never commit to git)
- Use environment variables for all sensitive data
- Implement proper authentication/authorization for production use
- Use read-only database users if possible
- Validate and sanitize all user inputs
- Use connection pooling with appropriate limits

## Troubleshooting

### Connection Errors

**Problem**: Cannot connect to database

**Solution**: 
- Check database credentials in `.env`
- Ensure PostgreSQL is running
- Verify network connectivity
- Check firewall rules

### Table Not Found

**Problem**: Table exists but API reports it doesn't exist

**Solution**:
- Verify table is in the `public` schema
- Check table name spelling (case-sensitive)
- Ensure database user has proper permissions

### Performance Issues

**Problem**: Slow response for large tables

**Solution**:
- Increase connection pool size in `database.js`
- Add indexes to `information_schema` if needed
- Consider caching for frequently compared tables

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

ISC

## Support

For issues and questions, please create an issue in the repository.

---

**Made with ❤️ for database integrity and DevOps automation**
