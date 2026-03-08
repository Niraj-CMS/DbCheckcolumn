# Multiple Table Comparison Feature - Summary

## What's New?

The application now supports comparing **multiple tables in a single request**, making it much more efficient for batch validations.

## New Features Added

### 1. New API Endpoint
**POST /api/compare/multiple**

Compare multiple tables at once:
```bash
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d '{
    "tableNames": ["users", "orders", "products", "customers"]
  }'
```

**Response includes:**
- Summary of all tables compared
- Individual reports for each table
- Aggregate statistics
- Overall match status

### 2. Batch Comparison Script
**`batch-compare.js`**

A command-line tool for comparing multiple tables with beautiful, colored output:

```bash
# Compare specific tables
node batch-compare.js users orders products

# Compare ALL tables in the database
node batch-compare.js --all
```

**Features:**
- ✅ Color-coded output (green = match, red = differences)
- ✅ Detailed difference breakdown per table
- ✅ Summary statistics
- ✅ Exit codes for CI/CD integration (0 = match, 1 = differences)
- ✅ Automatic table discovery with `--all` flag

### 3. NPM Scripts
New convenient scripts in `package.json`:

```bash
npm test              # Run API tests
npm run compare       # Batch compare tables
npm run compare:all   # Compare all tables
```

### 4. Updated Documentation
- **README.md**: Complete documentation of the new endpoint
- **QUICKSTART.md**: Quick examples for multiple table comparison
- **EXAMPLES.md**: Comprehensive examples in multiple languages

## File Changes

### New Files Created
1. **`batch-compare.js`** - Command-line batch comparison tool
2. **`EXAMPLES.md`** - Comprehensive usage examples

### Modified Files
1. **`src/controllers/comparisonController.js`** - Added `compareMultipleTables()` method
2. **`src/routes/index.js`** - Added `/api/compare/multiple` route
3. **`src/app.js`** - Updated API documentation
4. **`server.js`** - Updated startup message with new endpoint
5. **`package.json`** - Added npm scripts
6. **`README.md`** - Added comprehensive documentation
7. **`QUICKSTART.md`** - Added quick examples

## Usage Examples

### Basic Usage
```bash
# Single table (existing)
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d '{"tableName": "users"}'

# Multiple tables (NEW!)
curl -X POST http://localhost:3000/api/compare/multiple \
  -H "Content-Type: application/json" \
  -d '{"tableNames": ["users", "orders", "products"]}'
```

### Batch Script Usage
```bash
# Compare specific tables with detailed output
node batch-compare.js users orders products customers

# Compare ALL tables automatically
node batch-compare.js --all

# Using npm scripts
npm run compare:all
```

### CI/CD Integration
```yaml
# GitHub Actions Example
- name: Compare all database schemas
  run: |
    npm start &
    sleep 5
    node batch-compare.js --all
```

## Response Format

### Single Table Comparison (Existing)
```json
{
  "success": true,
  "report": {
    "tableName": "users",
    "summary": {
      "schemasMatch": true,
      "totalDifferences": 0
    },
    "differences": { ... }
  }
}
```

### Multiple Table Comparison (NEW!)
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
      "report": { ... }
    },
    {
      "tableName": "orders",
      "success": true,
      "report": { ... }
    }
  ]
}
```

## Benefits

### ⚡ Performance
- Compare multiple tables in a single HTTP request
- Parallel schema fetching within the service
- Reduced network overhead

### 🎯 Convenience
- No need to write loops or scripts
- Built-in batch comparison tool
- Easy CI/CD integration

### 📊 Better Reporting
- Aggregate statistics across all tables
- Color-coded console output
- Detailed breakdown per table
- Summary view of problematic tables

### 🔧 Flexibility
- Use API endpoint for programmatic access
- Use batch script for command-line operations
- Use npm scripts for quick checks
- Integrate into any workflow

## Backward Compatibility

✅ **100% Backward Compatible**
- Original `/api/compare` endpoint unchanged
- All existing functionality preserved
- No breaking changes

## Testing

All endpoints tested and working:
```bash
# Run all tests
npm test

# Or test manually
node test-api.js
```

## Documentation

📚 **Complete documentation available in:**
- `README.md` - Full documentation
- `QUICKSTART.md` - 5-minute setup guide
- `EXAMPLES.md` - Code examples in multiple languages

## Next Steps

1. ✅ Start the server: `npm start`
2. ✅ Test single table: `curl -X POST http://localhost:3000/api/compare ...`
3. ✅ Test multiple tables: `node batch-compare.js --all`
4. ✅ Integrate into your workflow

---

**Now you can efficiently compare multiple database tables in a single operation! 🚀**
