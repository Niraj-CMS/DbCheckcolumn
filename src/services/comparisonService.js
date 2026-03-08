/**
 * Comparison Service
 * Compares schemas between two databases and generates a detailed report
 */

class ComparisonService {
  /**
   * Compare table schemas between DEV and UAT
   * @param {Object} devSchema - Development database schema
   * @param {Object} uatSchema - UAT database schema
   * @returns {Object} Comparison report
   */
  compareSchemas(devSchema, uatSchema) {
    const report = {
      tableName: devSchema.tableName || uatSchema.tableName,
      timestamp: new Date().toISOString(),
      compareMode: 'STRUCTURE_ONLY',
      summary: {
        devExists: devSchema.exists,
        uatExists: uatSchema.exists,
        schemasMatch: false,
        totalDifferences: 0,
        checks: {
          tableNameMatch: true,
          columnNamesMatch: false,
          primaryKeysMatch: false,
          foreignKeysMatch: false
        }
      },
      differences: {
        columns: [],
        primaryKeys: [],
        foreignKeys: []
      }
    };

    // If table doesn't exist in one of the databases
    if (!devSchema.exists || !uatSchema.exists) {
      report.summary.schemasMatch = false;
      
      if (!devSchema.exists) {
        report.differences.columns.push({
          type: 'TABLE_MISSING',
          database: 'DEV',
          message: `Table '${report.tableName}' does not exist in DEV database`
        });
      }
      
      if (!uatSchema.exists) {
        report.differences.columns.push({
          type: 'TABLE_MISSING',
          database: 'UAT',
          message: `Table '${report.tableName}' does not exist in UAT database`
        });
      }
      
      report.summary.totalDifferences = report.differences.columns.length;
      report.summary.checks.columnNamesMatch = false;
      report.summary.checks.primaryKeysMatch = false;
      report.summary.checks.foreignKeysMatch = false;
      return report;
    }

    // Compare columns
    const columnDiffs = this.compareColumns(devSchema.columns, uatSchema.columns);
    report.differences.columns = columnDiffs;

    // Compare primary keys
    const pkDiffs = this.comparePrimaryKeys(devSchema.primaryKeys, uatSchema.primaryKeys);
    report.differences.primaryKeys = pkDiffs;

    // Compare foreign keys
    const fkDiffs = this.compareForeignKeys(devSchema.foreignKeys, uatSchema.foreignKeys);
    report.differences.foreignKeys = fkDiffs;

    // Calculate total differences
    report.summary.totalDifferences = 
      columnDiffs.length + 
      pkDiffs.length + 
      fkDiffs.length;

    report.summary.checks.columnNamesMatch = columnDiffs.length === 0;
    report.summary.checks.primaryKeysMatch = pkDiffs.length === 0;
    report.summary.checks.foreignKeysMatch = fkDiffs.length === 0;

    report.summary.schemasMatch = report.summary.totalDifferences === 0;

    return report;
  }

  /**
   * Compare columns between two schemas
   */
  compareColumns(devColumns, uatColumns) {
    const differences = [];
    const devColMap = new Map(devColumns.map(col => [col.name, col]));
    const uatColMap = new Map(uatColumns.map(col => [col.name, col]));

    // Check for columns in DEV but not in UAT
    for (const [colName] of devColMap) {
      if (!uatColMap.has(colName)) {
        differences.push({
          type: 'COLUMN_MISSING_IN_UAT',
          columnName: colName,
          existsIn: 'DEV',
          message: `Column '${colName}' exists in DEV but not in UAT`
        });
      }
    }

    // Check for columns in UAT but not in DEV
    for (const [colName] of uatColMap) {
      if (!devColMap.has(colName)) {
        differences.push({
          type: 'COLUMN_MISSING_IN_DEV',
          columnName: colName,
          existsIn: 'UAT',
          message: `Column '${colName}' exists in UAT but not in DEV`
        });
      }
    }

    return differences;
  }

  /**
   * Compare primary keys
   */
  comparePrimaryKeys(devPKs, uatPKs) {
    const differences = [];
    const devPKCols = devPKs.map(pk => pk.columnName).sort();
    const uatPKCols = uatPKs.map(pk => pk.columnName).sort();

    if (JSON.stringify(devPKCols) !== JSON.stringify(uatPKCols)) {
      differences.push({
        type: 'PRIMARY_KEY_DIFFERENCE',
        devPrimaryKeys: devPKs,
        uatPrimaryKeys: uatPKs,
        message: `Primary keys differ (DEV: [${devPKCols.join(', ')}], UAT: [${uatPKCols.join(', ')}])`
      });
    }

    return differences;
  }

  /**
   * Compare foreign keys
   */
  compareForeignKeys(devFKs, uatFKs) {
    const differences = [];
    const devFKMap = new Map(
      devFKs.map(fk => [`${fk.columnName}->${fk.foreignTableName}.${fk.foreignColumnName}`, fk])
    );
    const uatFKMap = new Map(
      uatFKs.map(fk => [`${fk.columnName}->${fk.foreignTableName}.${fk.foreignColumnName}`, fk])
    );

    // Check for FKs in DEV but not in UAT
    for (const [fkKey, devFK] of devFKMap) {
      if (!uatFKMap.has(fkKey)) {
        differences.push({
          type: 'FOREIGN_KEY_MISSING_IN_UAT',
          devForeignKey: devFK,
          uatForeignKey: null,
          message: `Foreign key '${devFK.constraintName}' exists in DEV but not in UAT`
        });
      }
    }

    // Check for FKs in UAT but not in DEV
    for (const [fkKey, uatFK] of uatFKMap) {
      if (!devFKMap.has(fkKey)) {
        differences.push({
          type: 'FOREIGN_KEY_MISSING_IN_DEV',
          devForeignKey: null,
          uatForeignKey: uatFK,
          message: `Foreign key '${uatFK.constraintName}' exists in UAT but not in DEV`
        });
      }
    }

    // Compare common foreign keys
    for (const [fkKey, devFK] of devFKMap) {
      const uatFK = uatFKMap.get(fkKey);
      
      if (uatFK) {
        if (devFK.updateRule !== uatFK.updateRule || devFK.deleteRule !== uatFK.deleteRule) {
          differences.push({
            type: 'FOREIGN_KEY_DIFFERENCE',
            devForeignKey: devFK,
            uatForeignKey: uatFK,
            message: `Foreign key '${devFK.constraintName}' has different rules (DEV: UPDATE=${devFK.updateRule}, DELETE=${devFK.deleteRule}, UAT: UPDATE=${uatFK.updateRule}, DELETE=${uatFK.deleteRule})`
          });
        }
      }
    }

    return differences;
  }

  /**
   * Compare indexes
   */
  compareIndexes(devIndexes, uatIndexes) {
    const differences = [];
    
    // Group indexes by name
    const devIndexMap = this.groupIndexesByName(devIndexes);
    const uatIndexMap = this.groupIndexesByName(uatIndexes);

    // Check for indexes in DEV but not in UAT
    for (const [indexName, devIndexGroup] of devIndexMap) {
      if (!uatIndexMap.has(indexName)) {
        differences.push({
          type: 'INDEX_MISSING_IN_UAT',
          indexName: indexName,
          devIndex: devIndexGroup,
          uatIndex: null,
          message: `Index '${indexName}' exists in DEV but not in UAT`
        });
      }
    }

    // Check for indexes in UAT but not in DEV
    for (const [indexName, uatIndexGroup] of uatIndexMap) {
      if (!devIndexMap.has(indexName)) {
        differences.push({
          type: 'INDEX_MISSING_IN_DEV',
          indexName: indexName,
          devIndex: null,
          uatIndex: uatIndexGroup,
          message: `Index '${indexName}' exists in UAT but not in DEV`
        });
      }
    }

    return differences;
  }

  /**
   * Group indexes by name
   */
  groupIndexesByName(indexes) {
    const grouped = new Map();
    
    for (const index of indexes) {
      if (!grouped.has(index.indexName)) {
        grouped.set(index.indexName, []);
      }
      grouped.get(index.indexName).push(index);
    }
    
    return grouped;
  }

  /**
   * Compare constraints
   */
  compareConstraints(devConstraints, uatConstraints) {
    const differences = [];
    const devConstMap = new Map(devConstraints.map(c => [c.constraintName, c]));
    const uatConstMap = new Map(uatConstraints.map(c => [c.constraintName, c]));

    // Check for constraints in DEV but not in UAT
    for (const [constName, devConst] of devConstMap) {
      if (!uatConstMap.has(constName)) {
        differences.push({
          type: 'CONSTRAINT_MISSING_IN_UAT',
          constraintName: constName,
          devConstraint: devConst,
          uatConstraint: null,
          message: `Constraint '${constName}' (${devConst.constraintType}) exists in DEV but not in UAT`
        });
      }
    }

    // Check for constraints in UAT but not in DEV
    for (const [constName, uatConst] of uatConstMap) {
      if (!devConstMap.has(constName)) {
        differences.push({
          type: 'CONSTRAINT_MISSING_IN_DEV',
          constraintName: constName,
          devConstraint: null,
          uatConstraint: uatConst,
          message: `Constraint '${constName}' (${uatConst.constraintType}) exists in UAT but not in DEV`
        });
      }
    }

    return differences;
  }
}

module.exports = new ComparisonService();
