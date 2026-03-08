const { devPool } = require('./src/config/database');
const schemaService = require('./src/services/schemaService');

async function withTimeout(promise, label, ms = 15000) {
  const start = Date.now();
  try {
    const result = await Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error(`${label} timeout after ${ms}ms`)), ms)),
    ]);
    console.log(label, 'OK', Date.now() - start, 'ms', Array.isArray(result) ? result.length : '');
    return result;
  } catch (error) {
    console.log(label, 'FAIL', Date.now() - start, 'ms', error.message);
    throw error;
  }
}

(async () => {
  try {
    await withTimeout(schemaService.checkTableExists(devPool, 'om_bids', 'tenant_nhai_v2'), 'exists', 15000);
    await withTimeout(schemaService.getColumns(devPool, 'om_bids', 'tenant_nhai_v2'), 'columns', 15000);
    await withTimeout(schemaService.getPrimaryKeys(devPool, 'om_bids', 'tenant_nhai_v2'), 'primaryKeys', 15000);
    await withTimeout(schemaService.getForeignKeys(devPool, 'om_bids', 'tenant_nhai_v2'), 'foreignKeys', 15000);
  } catch (error) {
    process.exitCode = 1;
  } finally {
    await devPool.end().catch(() => {});
  }
})();
