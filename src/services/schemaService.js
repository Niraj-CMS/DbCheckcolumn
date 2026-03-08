/**
 * Schema Service
 * Fetches database schema information including columns, types, constraints, keys
 */

class SchemaService {
  normalizeSchemaName(schemaName) {
    const normalized = schemaName || 'public';

    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(normalized)) {
      throw new Error(`Invalid schema name '${normalized}'`);
    }

    return normalized;
  }

  /**
   * Get table schema information
   * @param {Pool} pool - PostgreSQL connection pool
   * @param {string} tableName - Name of the table
   * @param {string} schemaName - Database schema name
   * @returns {Object} Schema information
   */
  async getTableSchema(pool, tableName, schemaName = 'public', databaseName = 'Database') {
    try {
      const safeSchemaName = this.normalizeSchemaName(schemaName);
  const startTime = Date.now();
  console.log(`  [${databaseName}] Fetching schema for ${safeSchemaName}.${tableName}...`);


      // Check if table exists
        const existsStart = Date.now();
      const tableExists = await this.checkTableExists(pool, tableName, safeSchemaName);
        console.log(`    ├─ Table exists check: ${Date.now() - existsStart}ms`);
      
      if (!tableExists) {
        return {
          exists: false,
          tableName: tableName,
          schemaName: safeSchemaName,
          databaseName: databaseName,
          message: `Table '${safeSchemaName}.${tableName}' does not exist in ${databaseName} database`
        };
      }

      // Get all schema information in parallel
        const queriesStart = Date.now();
        console.log(`    ├─ Fetching columns, keys, indexes, constraints...`);
      
      const [columns, primaryKeys, foreignKeys, indexes, constraints] = await Promise.all([
        this.getColumns(pool, tableName, safeSchemaName),
        this.getPrimaryKeys(pool, tableName, safeSchemaName),
        this.getForeignKeys(pool, tableName, safeSchemaName),
        this.getIndexes(pool, tableName, safeSchemaName),
        this.getConstraints(pool, tableName, safeSchemaName)
      ]);
      
  console.log(`    ├─ Schema queries completed: ${Date.now() - queriesStart}ms`);
  console.log(`    └─ Total time: ${Date.now() - startTime}ms`);

      return {
        exists: true,
        tableName: tableName,
        schemaName: safeSchemaName,
        databaseName: databaseName,
        columns: columns,
        primaryKeys: primaryKeys,
        foreignKeys: foreignKeys,
        indexes: indexes,
        constraints: constraints
      };
    } catch (error) {
      throw new Error(`[${databaseName}] Error fetching schema for table '${tableName}': ${error.message}`);
    }
  }

  /**
   * Check if table exists in database
   */
  async checkTableExists(pool, tableName, schemaName) {
    const query = `
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = $1
        AND table_name = $2
      );
    `;
    
    const result = await pool.query(query, [schemaName, tableName]);
    return result.rows[0].exists;
  }

  /**
   * Get column information
   */
  async getColumns(pool, tableName, schemaName) {
    const query = `
      SELECT 
        column_name,
        data_type,
        character_maximum_length,
        numeric_precision,
        numeric_scale,
        is_nullable,
        column_default,
        ordinal_position,
        udt_name
      FROM information_schema.columns
      WHERE table_schema = $1
        AND table_name = $2
      ORDER BY ordinal_position;
    `;
    
    const result = await pool.query(query, [schemaName, tableName]);
    return result.rows.map(row => ({
      name: row.column_name,
      dataType: row.data_type,
      udtName: row.udt_name,
      maxLength: row.character_maximum_length,
      numericPrecision: row.numeric_precision,
      numericScale: row.numeric_scale,
      isNullable: row.is_nullable === 'YES',
      defaultValue: row.column_default,
      position: row.ordinal_position
    }));
  }

  /**
   * Get primary keys
   */
  async getPrimaryKeys(pool, tableName, schemaName) {
    const query = `
      SELECT 
        kcu.column_name,
        kcu.ordinal_position,
        tc.constraint_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu 
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      WHERE tc.constraint_type = 'PRIMARY KEY'
        AND tc.table_schema = $1
        AND tc.table_name = $2
      ORDER BY kcu.ordinal_position;
    `;
    
    const result = await pool.query(query, [schemaName, tableName]);
    return result.rows.map(row => ({
      columnName: row.column_name,
      constraintName: row.constraint_name,
      position: row.ordinal_position
    }));
  }

  /**
   * Get foreign keys
   */
  async getForeignKeys(pool, tableName, schemaName) {
    const query = `
      SELECT 
        tc.constraint_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name,
        rc.update_rule,
        rc.delete_rule
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      JOIN information_schema.referential_constraints AS rc
        ON rc.constraint_name = tc.constraint_name
        AND rc.constraint_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = $1
        AND tc.table_name = $2;
    `;
    
    const result = await pool.query(query, [schemaName, tableName]);
    return result.rows.map(row => ({
      constraintName: row.constraint_name,
      columnName: row.column_name,
      foreignTableName: row.foreign_table_name,
      foreignColumnName: row.foreign_column_name,
      updateRule: row.update_rule,
      deleteRule: row.delete_rule
    }));
  }

  /**
   * Get indexes
   */
  async getIndexes(pool, tableName, schemaName) {
    const query = `
      SELECT
        i.relname AS index_name,
        a.attname AS column_name,
        am.amname AS index_type,
        ix.indisunique AS is_unique,
        ix.indisprimary AS is_primary
      FROM pg_class t
      JOIN pg_namespace ns ON ns.oid = t.relnamespace
      JOIN pg_index ix ON t.oid = ix.indrelid
      JOIN pg_class i ON i.oid = ix.indexrelid
      JOIN pg_am am ON i.relam = am.oid
      JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(ix.indkey)
      WHERE t.relkind = 'r'
        AND ns.nspname = $1
        AND t.relname = $2
      ORDER BY i.relname, a.attnum;
    `;
    
    const result = await pool.query(query, [schemaName, tableName]);
    return result.rows.map(row => ({
      indexName: row.index_name,
      columnName: row.column_name,
      indexType: row.index_type,
      isUnique: row.is_unique,
      isPrimary: row.is_primary
    }));
  }

  /**
   * Get all constraints (CHECK, UNIQUE, etc.)
   */
  async getConstraints(pool, tableName, schemaName) {
    const query = `
      SELECT 
        tc.constraint_name,
        tc.constraint_type,
        kcu.column_name,
        cc.check_clause
      FROM information_schema.table_constraints tc
      LEFT JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      LEFT JOIN information_schema.check_constraints cc
        ON tc.constraint_name = cc.constraint_name
        AND tc.constraint_schema = cc.constraint_schema
      WHERE tc.table_schema = $1
        AND tc.table_name = $2
        AND tc.constraint_type NOT IN ('PRIMARY KEY', 'FOREIGN KEY')
      ORDER BY tc.constraint_type, tc.constraint_name;
    `;
    
    const result = await pool.query(query, [schemaName, tableName]);
    return result.rows.map(row => ({
      constraintName: row.constraint_name,
      constraintType: row.constraint_type,
      columnName: row.column_name,
      checkClause: row.check_clause
    }));
  }
}

module.exports = new SchemaService();
