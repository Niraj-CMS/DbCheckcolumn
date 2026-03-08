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
          columnTypesMatch: false,
          primaryKeysMatch: null,
          foreignKeysMatch: null
        }
      },
      schemaDetails: {
        dev: {
          primaryKeys: [],
          foreignKeys: []
        },
        uat: {
          primaryKeys: [],
          foreignKeys: []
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
      report.summary.checks.columnTypesMatch = false;
      return report;
    }

    // Add schema details
    report.schemaDetails.dev.primaryKeys = this.formatPrimaryKeysForDisplay(devSchema.primaryKeys);
    report.schemaDetails.dev.foreignKeys = this.formatForeignKeysForDisplay(devSchema.foreignKeys);
    report.schemaDetails.uat.primaryKeys = this.formatPrimaryKeysForDisplay(uatSchema.primaryKeys);
    report.schemaDetails.uat.foreignKeys = this.formatForeignKeysForDisplay(uatSchema.foreignKeys);

    // Compare columns
    const columnDiffs = this.compareColumns(devSchema.columns, uatSchema.columns);
    report.differences.columns = columnDiffs;

    // Compare primary keys
    const primaryKeyDiffs = this.comparePrimaryKeys(devSchema.primaryKeys, uatSchema.primaryKeys);
    report.differences.primaryKeys = primaryKeyDiffs;

    // Compare foreign keys
    const foreignKeyDiffs = this.compareForeignKeys(devSchema.foreignKeys, uatSchema.foreignKeys);
    report.differences.foreignKeys = foreignKeyDiffs;

    // Calculate total differences
    report.summary.totalDifferences = columnDiffs.length + primaryKeyDiffs.length + foreignKeyDiffs.length;

    const hasMissingColumnDiff = columnDiffs.some(diff =>
      diff.type === 'COLUMN_MISSING_IN_UAT' || diff.type === 'COLUMN_MISSING_IN_DEV'
    );
    const hasColumnTypeDiff = columnDiffs.some(diff => diff.type === 'COLUMN_TYPE_DIFFERENCE');

    report.summary.checks.columnNamesMatch = !hasMissingColumnDiff;
    report.summary.checks.columnTypesMatch = !hasColumnTypeDiff;
    report.summary.checks.primaryKeysMatch = primaryKeyDiffs.length === 0;
    report.summary.checks.foreignKeysMatch = foreignKeyDiffs.length === 0;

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
    const devColumnNames = [...devColMap.keys()];
    const uatColumnNames = [...uatColMap.keys()];

    // Check for columns in DEV but not in UAT
    for (const [colName] of devColMap) {
      if (!uatColMap.has(colName)) {
        const suggestion = this.findClosestColumnName(colName, uatColumnNames);
        differences.push({
          type: 'COLUMN_MISSING_IN_UAT',
          columnName: colName,
          existsIn: 'DEV',
          suggestedColumnInUAT: suggestion,
          message: suggestion
            ? `Column '${colName}' exists in DEV but not in UAT. Possible spelling match in UAT: '${suggestion}'`
            : `Column '${colName}' exists in DEV but not in UAT`
        });
      }
    }

    // Check for columns in UAT but not in DEV
    for (const [colName] of uatColMap) {
      if (!devColMap.has(colName)) {
        const suggestion = this.findClosestColumnName(colName, devColumnNames);
        differences.push({
          type: 'COLUMN_MISSING_IN_DEV',
          columnName: colName,
          existsIn: 'UAT',
          suggestedColumnInDEV: suggestion,
          message: suggestion
            ? `Column '${colName}' exists in UAT but not in DEV. Possible spelling match in DEV: '${suggestion}'`
            : `Column '${colName}' exists in UAT but not in DEV`
        });
      }
    }

    // Compare common columns for type differences
    for (const [colName, devCol] of devColMap) {
      const uatCol = uatColMap.get(colName);

      if (!uatCol) {
        continue;
      }

      if (devCol.dataType !== uatCol.dataType || devCol.udtName !== uatCol.udtName) {
        differences.push({
          type: 'COLUMN_TYPE_DIFFERENCE',
          columnName: colName,
          devType: `${devCol.dataType} (${devCol.udtName})`,
          uatType: `${uatCol.dataType} (${uatCol.udtName})`,
          message: `Column '${colName}' type differs (DEV: ${devCol.dataType}/${devCol.udtName}, UAT: ${uatCol.dataType}/${uatCol.udtName})`
        });
      }
    }

    return differences;
  }

  findClosestColumnName(sourceName, candidates) {
    if (!candidates || candidates.length === 0) {
      return null;
    }

    const normalizedSource = this.normalizeColumnName(sourceName);
    let bestCandidate = null;
    let bestDistance = Number.MAX_SAFE_INTEGER;

    for (const candidate of candidates) {
      const normalizedCandidate = this.normalizeColumnName(candidate);

      // Prefer exact normalized match first (e.g. camelCase vs snake_case case differences).
      if (normalizedCandidate === normalizedSource) {
        return candidate;
      }

      const distance = this.levenshteinDistance(normalizedSource, normalizedCandidate);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestCandidate = candidate;
      }
    }

    // Avoid noisy suggestions for completely different names.
    const maxDistance = Math.max(1, Math.floor(normalizedSource.length * 0.35));
    return bestDistance <= maxDistance ? bestCandidate : null;
  }

  /**
   * Format primary keys for display
   */
  formatPrimaryKeysForDisplay(pks) {
    const grouped = this.groupPrimaryKeysByConstraint(pks);
    const result = [];
    
    for (const [constraintName, pkGroup] of grouped) {
      result.push({
        constraintName: constraintName,
        columns: pkGroup.map(pk => pk.columnName).sort()
      });
    }
    
    return result;
  }

  /**
   * Format foreign keys for display
   */
  formatForeignKeysForDisplay(fks) {
    const grouped = this.groupForeignKeysByConstraint(fks);
    const result = [];
    
    for (const [constraintName, fkGroup] of grouped) {
      const fk = fkGroup[0]; // Get first to access common properties
      result.push({
        constraintName: constraintName,
        columns: fkGroup.map(f => f.columnName),
        referencedTable: fk.foreignTableName,
        referencedColumns: fkGroup.map(f => f.foreignColumnName),
        onUpdate: fk.updateRule,
        onDelete: fk.deleteRule
      });
    }
    
    return result;
  }

  /**
   * Normalize column name for comparison
   */
  normalizeColumnName(name) {
    return String(name).toLowerCase().replace(/[_\s-]/g, '');
  }

  /**
   * Compare primary keys between DEV and UAT
   */
  comparePrimaryKeys(devPKs, uatPKs) {
    const differences = [];
    
    // Group by constraint name
    const devPKMap = this.groupPrimaryKeysByConstraint(devPKs);
    const uatPKMap = this.groupPrimaryKeysByConstraint(uatPKs);

    // Check for PKs in DEV but not in UAT
    for (const [constraintName, devPK] of devPKMap) {
      if (!uatPKMap.has(constraintName)) {
        differences.push({
          type: 'PK_MISSING_IN_UAT',
          constraintName: constraintName,
          devPrimaryKey: devPK,
          uatPrimaryKey: null,
          message: `Primary key '${constraintName}' exists in DEV but not in UAT`
        });
      } else {
        // Compare column lists
        const uatPK = uatPKMap.get(constraintName);
        const devColumns = devPK.map(pk => pk.columnName).sort().join(',');
        const uatColumns = uatPK.map(pk => pk.columnName).sort().join(',');
        
        if (devColumns !== uatColumns) {
          differences.push({
            type: 'PK_COLUMN_MISMATCH',
            constraintName: constraintName,
            devColumns: devPK.map(pk => pk.columnName),
            uatColumns: uatPK.map(pk => pk.columnName),
            message: `Primary key '${constraintName}' has different columns (DEV: [${devColumns}], UAT: [${uatColumns}])`
          });
        }
      }
    }

    // Check for PKs in UAT but not in DEV
    for (const [constraintName, uatPK] of uatPKMap) {
      if (!devPKMap.has(constraintName)) {
        differences.push({
          type: 'PK_MISSING_IN_DEV',
          constraintName: constraintName,
          devPrimaryKey: null,
          uatPrimaryKey: uatPK,
          message: `Primary key '${constraintName}' exists in UAT but not in DEV`
        });
      }
    }

    return differences;
  }

  /**
   * Group primary keys by constraint name
   */
  groupPrimaryKeysByConstraint(pks) {
    const grouped = new Map();
    for (const pk of pks) {
      const constraintName = pk.constraintName;
      if (!grouped.has(constraintName)) {
        grouped.set(constraintName, []);
      }
      grouped.get(constraintName).push(pk);
    }
    return grouped;
  }

  /**
   * Compare foreign keys between DEV and UAT
   */
  compareForeignKeys(devFKs, uatFKs) {
    const differences = [];
    
    // Group by constraint name
    const devFKMap = this.groupForeignKeysByConstraint(devFKs);
    const uatFKMap = this.groupForeignKeysByConstraint(uatFKs);

    // Check for FKs in DEV but not in UAT
    for (const [constraintName, devFK] of devFKMap) {
      if (!uatFKMap.has(constraintName)) {
        differences.push({
          type: 'FK_MISSING_IN_UAT',
          constraintName: constraintName,
          devForeignKey: devFK,
          uatForeignKey: null,
          message: `Foreign key '${constraintName}' exists in DEV but not in UAT`
        });
      } else {
        // Compare FK details
        const uatFK = uatFKMap.get(constraintName);
        const devFKStr = JSON.stringify(devFK.map(fk => ({
          column: fk.columnName,
          refTable: fk.foreignTableName,
          refColumn: fk.foreignColumnName,
          updateRule: fk.updateRule,
          deleteRule: fk.deleteRule
        })));
        const uatFKStr = JSON.stringify(uatFK.map(fk => ({
          column: fk.columnName,
          refTable: fk.foreignTableName,
          refColumn: fk.foreignColumnName,
          updateRule: fk.updateRule,
          deleteRule: fk.deleteRule
        })));
        
        if (devFKStr !== uatFKStr) {
          differences.push({
            type: 'FK_DEFINITION_MISMATCH',
            constraintName: constraintName,
            devForeignKey: devFK,
            uatForeignKey: uatFK,
            message: `Foreign key '${constraintName}' has different definitions between DEV and UAT`
          });
        }
      }
    }

    // Check for FKs in UAT but not in DEV
    for (const [constraintName, uatFK] of uatFKMap) {
      if (!devFKMap.has(constraintName)) {
        differences.push({
          type: 'FK_MISSING_IN_DEV',
          constraintName: constraintName,
          devForeignKey: null,
          uatForeignKey: uatFK,
          message: `Foreign key '${constraintName}' exists in UAT but not in DEV`
        });
      }
    }

    return differences;
  }

  /**
   * Group foreign keys by constraint name
   */
  groupForeignKeysByConstraint(fks) {
    const grouped = new Map();
    for (const fk of fks) {
      const constraintName = fk.constraintName;
      if (!grouped.has(constraintName)) {
        grouped.set(constraintName, []);
      }
      grouped.get(constraintName).push(fk);
    }
    return grouped;
  }

  levenshteinDistance(a, b) {
    const rows = a.length + 1;
    const cols = b.length + 1;
    const matrix = Array.from({ length: rows }, () => new Array(cols).fill(0));

    for (let i = 0; i < rows; i++) {
      matrix[i][0] = i;
    }

    for (let j = 0; j < cols; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i < rows; i++) {
      for (let j = 1; j < cols; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j - 1] + cost
        );
      }
    }

    return matrix[a.length][b.length];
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
