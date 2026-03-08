const { Client } = require('pg');

async function connectToUAT() {
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('🔄 Connecting to UAT Database...');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const config = {
    host: 'nhai-uat-db.cwvolmdhozkv.ap-south-1.rds.amazonaws.com',
    port: 5432,
    database: 'nhaidic',
    user: 'postgres',
    password: 'CMSnhai1750',
    connectionTimeoutMillis: 90000, // 90 seconds
    statement_timeout: 120000,
    query_timeout: 120000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
    ssl: {
      rejectUnauthorized: false
    }
  };

  console.log('Configuration:');
  console.log('  Host:', config.host);
  console.log('  Port:', config.port);
  console.log('  Database:', config.database);
  console.log('  User:', config.user);
  console.log('  SSL: Enabled (rejectUnauthorized: false)');
  console.log('  Timeout: 90 seconds\n');

  const client = new Client(config);

  try {
    console.log('⏳ Attempting connection (this may take up to 90 seconds)...\n');
    
    await client.connect();
    
    console.log('✅ CONNECTION SUCCESSFUL!\n');
    console.log('─'.repeat(60));
    
    // Test 1: Get server time and version
    console.log('\n📊 Test 1: Basic Query');
    const basicQuery = await client.query('SELECT NOW() as server_time, version()');
    console.log('  Server Time:', basicQuery.rows[0].server_time);
    console.log('  PostgreSQL Version:', basicQuery.rows[0].version.substring(0, 50) + '...');
    
    // Test 2: Check schema exists
    console.log('\n📊 Test 2: Checking tenant_nhai_v2 schema');
    const schemaCheck = await client.query(
      "SELECT schema_name FROM information_schema.schemata WHERE schema_name = 'tenant_nhai_v2'"
    );
    if (schemaCheck.rows.length > 0) {
      console.log('  ✅ Schema "tenant_nhai_v2" exists');
    } else {
      console.log('  ❌ Schema "tenant_nhai_v2" NOT FOUND');
    }
    
    // Test 3: Count tables in schema
    console.log('\n📊 Test 3: Tables in tenant_nhai_v2 schema');
    const tableCount = await client.query(
      `SELECT COUNT(*) as count 
       FROM information_schema.tables 
       WHERE table_schema = 'tenant_nhai_v2'`
    );
    console.log('  Total Tables:', tableCount.rows[0].count);
    
    // Test 4: Check specific tables
    console.log('\n📊 Test 4: Checking specific tables');
    const tables = [
      'om_bids',
      'om_bid_loa_master',
      'om_performance_security',
      'om_performance_security_verification',
      'om_bid_agreement',
      'om_bid_appointment_details'
    ];
    
    for (const tableName of tables) {
      const tableCheck = await client.query(
        `SELECT table_name 
         FROM information_schema.tables 
         WHERE table_schema = 'tenant_nhai_v2' 
         AND table_name = $1`,
        [tableName]
      );
      
      if (tableCheck.rows.length > 0) {
        console.log(`  ✅ ${tableName}`);
      } else {
        console.log(`  ❌ ${tableName} - NOT FOUND`);
      }
    }
    
    await client.end();
    
    console.log('\n═══════════════════════════════════════════════════════════');
    console.log('✅ UAT DATABASE CONNECTION SUCCESSFUL!');
    console.log('═══════════════════════════════════════════════════════════\n');
    
  } catch (error) {
    console.log('\n❌ CONNECTION FAILED!\n');
    console.log('Error Details:');
    console.log('  Message:', error.message);
    if (error.code) console.log('  Code:', error.code);
    if (error.detail) console.log('  Detail:', error.detail);
    if (error.hint) console.log('  Hint:', error.hint);
    
    console.log('\n💡 Troubleshooting:');
    console.log('  1. Verify VPN is connected');
    console.log('  2. Check if RDS security group allows your IP');
    console.log('  3. Confirm RDS is in "available" state');
    console.log('  4. Check if password is correct (no spaces)');
    console.log('\n═══════════════════════════════════════════════════════════\n');
    
    try {
      await client.end();
    } catch (e) {
      // Ignore cleanup errors
    }
    
    process.exit(1);
  }
}

connectToUAT();
