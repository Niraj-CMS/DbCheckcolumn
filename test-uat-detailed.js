const { Client } = require('pg');
require('dotenv').config();

async function testUATConnection() {
  console.log('\n🔍 Detailed UAT Database Connection Test\n');
  console.log('Configuration:');
  console.log('  Host:', process.env.UAT_DB_HOST);
  console.log('  Port:', process.env.UAT_DB_PORT);
  console.log('  Database:', process.env.UAT_DB_NAME);
  console.log('  User:', process.env.UAT_DB_USER);
  console.log('  Password:', process.env.UAT_DB_PASSWORD ? '***' + process.env.UAT_DB_PASSWORD.slice(-4) : 'NOT SET');
  console.log('  Schema:', process.env.UAT_DB_SCHEMA);
  console.log('');

  // Try different SSL configurations
  const sslConfigs = [
    { name: 'SSL with rejectUnauthorized: false', ssl: { rejectUnauthorized: false } },
    { name: 'SSL enabled (true)', ssl: true },
    { name: 'No SSL', ssl: false },
  ];

  for (const config of sslConfigs) {
    console.log(`\nTrying: ${config.name}`);
    console.log('─'.repeat(60));
    
    const client = new Client({
      host: process.env.UAT_DB_HOST,
      port: process.env.UAT_DB_PORT,
      database: process.env.UAT_DB_NAME,
      user: process.env.UAT_DB_USER,
      password: process.env.UAT_DB_PASSWORD,
      connectionTimeoutMillis: 60000, // Increased to 60 seconds
      statement_timeout: 120000,
      query_timeout: 120000,
      ssl: config.ssl,
    });

    try {
      console.log('  Connecting...');
      await client.connect();
      console.log('  ✅ Connection successful!');
      
      // Try a simple query
      const result = await client.query('SELECT NOW() as server_time, version()');
      console.log('  ✅ Query successful!');
      console.log('  Server Time:', result.rows[0].server_time);
      console.log('  Version:', result.rows[0].version.split('\n')[0]);
      
      // Check schema
      const schemaResult = await client.query(
        `SELECT COUNT(*) as table_count 
         FROM information_schema.tables 
         WHERE table_schema = $1`,
        [process.env.UAT_DB_SCHEMA]
      );
      console.log('  Tables in', process.env.UAT_DB_SCHEMA, ':', schemaResult.rows[0].table_count);
      
      await client.end();
      console.log('\n✅ SUCCESS! Use this SSL configuration in database.js\n');
      break; // Stop after first successful connection
      
    } catch (error) {
      console.log('  ❌ Failed:', error.message);
      if (error.code) {
        console.log('  Error Code:', error.code);
      }
      try {
        await client.end();
      } catch (e) {
        // Ignore cleanup errors
      }
    }
  }
}

testUATConnection().catch(console.error);
