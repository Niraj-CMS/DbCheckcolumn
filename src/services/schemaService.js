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

      // Fetch columns, primary keys, and foreign keys
      const queriesStart = Date.now();
      console.log(`    ├─ Fetching columns, PKs, and FKs...`);

      const [columns, primaryKeys, foreignKeys] = await Promise.all([
        this.getColumns(pool, tableName, safeSchemaName),
        this.getPrimaryKeys(pool, tableName, safeSchemaName),
        this.getForeignKeys(pool, tableName, safeSchemaName)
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
        indexes: [],
        constraints: []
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
        att.attname AS column_name,
        typ.typname AS data_type,
        att.attnum AS ordinal_position,
        typ.typname AS udt_name
      FROM pg_attribute att
      JOIN pg_class cls
        ON cls.oid = att.attrelid
      JOIN pg_namespace nsp
        ON nsp.oid = cls.relnamespace
      JOIN pg_type typ
        ON typ.oid = att.atttypid
      WHERE nsp.nspname = $1
        AND cls.relname = $2
        AND cls.relkind = 'r'
        AND att.attnum > 0
        AND NOT att.attisdropped
      ORDER BY att.attnum;
    `;
    
    const result = await pool.query(query, [schemaName, tableName]);
    return result.rows.map(row => ({
      name: row.column_name,
      dataType: row.data_type,
      udtName: row.udt_name,
      maxLength: null,
      numericPrecision: null,
      numericScale: null,
      isNullable: null,
      defaultValue: null,
      position: row.ordinal_position
    }));
  }

  /**
   * Get primary keys
   */
  async getPrimaryKeys(pool, tableName, schemaName) {
    const query = `
      SELECT
        att.attname AS column_name,
        keycols.ordinality AS ordinal_position,
        con.conname AS constraint_name
      FROM pg_constraint con
      JOIN pg_class tbl
        ON tbl.oid = con.conrelid
      JOIN pg_namespace ns
        ON ns.oid = tbl.relnamespace
      JOIN unnest(con.conkey) WITH ORDINALITY AS keycols(attnum, ordinality)
        ON true
      JOIN pg_attribute att
        ON att.attrelid = tbl.oid
        AND att.attnum = keycols.attnum
      WHERE con.contype = 'p'
        AND ns.nspname = $1
        AND tbl.relname = $2
      ORDER BY keycols.ordinality;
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
        con.conname AS constraint_name,
        src_att.attname AS column_name,
        ref_tbl.relname AS foreign_table_name,
        ref_att.attname AS foreign_column_name,
        CASE con.confupdtype
          WHEN 'a' THEN 'NO ACTION'
          WHEN 'r' THEN 'RESTRICT'
          WHEN 'c' THEN 'CASCADE'
          WHEN 'n' THEN 'SET NULL'
          WHEN 'd' THEN 'SET DEFAULT'
          ELSE con.confupdtype::text
        END AS update_rule,
        CASE con.confdeltype
          WHEN 'a' THEN 'NO ACTION'
          WHEN 'r' THEN 'RESTRICT'
          WHEN 'c' THEN 'CASCADE'
          WHEN 'n' THEN 'SET NULL'
          WHEN 'd' THEN 'SET DEFAULT'
          ELSE con.confdeltype::text
        END AS delete_rule
      FROM pg_constraint con
      JOIN pg_class src_tbl
        ON src_tbl.oid = con.conrelid
      JOIN pg_namespace src_ns
        ON src_ns.oid = src_tbl.relnamespace
      JOIN pg_class ref_tbl
        ON ref_tbl.oid = con.confrelid
      JOIN unnest(con.conkey, con.confkey) WITH ORDINALITY AS keymap(src_attnum, ref_attnum, ordinality)
        ON true
      JOIN pg_attribute src_att
        ON src_att.attrelid = src_tbl.oid
        AND src_att.attnum = keymap.src_attnum
      JOIN pg_attribute ref_att
        ON ref_att.attrelid = ref_tbl.oid
        AND ref_att.attnum = keymap.ref_attnum
      WHERE con.contype = 'f'
        AND src_ns.nspname = $1
        AND src_tbl.relname = $2
      ORDER BY con.conname, keymap.ordinality;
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
