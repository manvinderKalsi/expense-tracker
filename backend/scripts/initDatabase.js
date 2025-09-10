const { initializeDatabase } = require('../models/database');

async function initDB() {
  try {
    console.log('Initializing database...');
    await initializeDatabase();
    console.log('Database initialized successfully!');
    
    console.log('Database tables created:');
    console.log('- transactions: Stores all transaction data');
    console.log('- categories: Stores expense categories and keywords');
    console.log('- statements: Tracks uploaded PDF statements');
    
    console.log('\nDefault categories added:');
    console.log('- Food & Dining');
    console.log('- Transportation'); 
    console.log('- Shopping');
    console.log('- Entertainment');
    console.log('- Utilities');
    console.log('- Healthcare');
    console.log('- Education');
    console.log('- Travel');
    console.log('- Financial');
    console.log('- Home & Garden');
    console.log('- Personal Care');
    console.log('- Income');
    
    process.exit(0);
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
}

initDB();