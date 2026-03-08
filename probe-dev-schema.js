const { Client } = require('pg');
require('dotenv').config();

async function run() {
  const client = new Client({
    host: process.env.DEV_DB_HOST,
    port: Number(process.env.DEV_DB_PORT),
    database: process.env.DEV_DB_NAME,
    user: process.env.DEV_DB_USER,
    password: process.env.DEV_DB_PASSWORD,
    connectionTimeoutMillis: 15000,
    ssl: false,
  });

  try {
    const t0 = Date.now();
    await client.connect();
    console.log('connect', Date.now() - t0, 'ms');

    const q1 = Date.now();
    const existsResult = await client.query(
      "SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'tenant_nhai_v2' AND table_name = 'om_bids')"
    );
    console.log('exists', Date.now() - q1, 'ms', existsResult.rows[0].exists);

    const q2 = Date.now();
    const columnsResult = await client.query(
      "SELECT column_name FROM information_schema.columns WHERE table_schema = 'tenant_nhai_v2' AND table_name = 'om_bids' ORDER BY ordinal_position"
    );
    console.log('columns', Date.now() - q2, 'ms', columnsResult.rowCount);
  } catch (error) {
    console.log('DEV probe FAIL', error.code || '', error.message);
  } finally {
    await client.end().catch(() => {});
  }
}

run();
