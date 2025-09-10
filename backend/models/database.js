const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs').promises;

const DB_PATH = process.env.DB_PATH || './database/expenses.db';

class Database {
  constructor() {
    this.db = null;
  }

  async connect() {
    return new Promise((resolve, reject) => {
      // Ensure database directory exists
      const dbDir = path.dirname(DB_PATH);
      require('fs').mkdirSync(dbDir, { recursive: true });

      this.db = new sqlite3.Database(DB_PATH, (err) => {
        if (err) {
          console.error('Error opening database:', err);
          reject(err);
        } else {
          console.log('Connected to SQLite database');
          resolve();
        }
      });
    });
  }

  async createTables() {
    const createTransactionsTable = `
      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        description TEXT NOT NULL,
        amount REAL NOT NULL,
        merchant TEXT,
        category TEXT DEFAULT 'uncategorized',
        subcategory TEXT,
        account_type TEXT,
        statement_id TEXT,
        raw_text TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    const createCategoriesTable = `
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        color TEXT DEFAULT '#6366f1',
        parent_id INTEGER,
        keywords TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (parent_id) REFERENCES categories (id)
      )
    `;

    const createStatementsTable = `
      CREATE TABLE IF NOT EXISTS statements (
        id TEXT PRIMARY KEY,
        filename TEXT NOT NULL,
        upload_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        processed_date DATETIME,
        transaction_count INTEGER DEFAULT 0,
        status TEXT DEFAULT 'pending',
        error_message TEXT
      )
    `;

    const createIndexes = [
      'CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date)',
      'CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category)',
      'CREATE INDEX IF NOT EXISTS idx_transactions_merchant ON transactions(merchant)',
      'CREATE INDEX IF NOT EXISTS idx_transactions_statement ON transactions(statement_id)'
    ];

    try {
      await this.run(createTransactionsTable);
      await this.run(createCategoriesTable);
      await this.run(createStatementsTable);
      
      for (const index of createIndexes) {
        await this.run(index);
      }

      // Insert default categories
      await this.insertDefaultCategories();
      
      console.log('Database tables created successfully');
    } catch (error) {
      console.error('Error creating tables:', error);
      throw error;
    }
  }

  async insertDefaultCategories() {
    const defaultCategories = [
      { name: 'Food & Dining', keywords: 'restaurant,food,dining,grocery,cafe,bar,pizza,mcdonalds,starbucks,subway,chipotle' },
      { name: 'Transportation', keywords: 'gas,fuel,uber,lyft,taxi,parking,metro,train,bus,airline,flight' },
      { name: 'Shopping', keywords: 'amazon,walmart,target,costco,store,shop,retail,clothing,electronics' },
      { name: 'Entertainment', keywords: 'movie,theater,netflix,spotify,game,entertainment,concert,music' },
      { name: 'Utilities', keywords: 'electric,water,gas,internet,phone,cable,utility,bill' },
      { name: 'Healthcare', keywords: 'medical,doctor,pharmacy,hospital,health,dental,vision,prescription' },
      { name: 'Education', keywords: 'school,college,university,education,book,tuition,course' },
      { name: 'Travel', keywords: 'hotel,airbnb,travel,vacation,rental,booking,expedia' },
      { name: 'Financial', keywords: 'bank,atm,fee,transfer,payment,loan,credit,interest' },
      { name: 'Home & Garden', keywords: 'home,garden,furniture,appliance,repair,maintenance,hardware' },
      { name: 'Personal Care', keywords: 'salon,spa,beauty,cosmetic,personal,care,barber' },
      { name: 'Income', keywords: 'salary,paycheck,refund,dividend,interest,income,deposit' }
    ];

    for (const category of defaultCategories) {
      try {
        await this.run(
          'INSERT OR IGNORE INTO categories (name, keywords) VALUES (?, ?)',
          [category.name, category.keywords]
        );
      } catch (error) {
        // Ignore duplicate key errors
        if (!error.message.includes('UNIQUE constraint failed')) {
          console.error('Error inserting category:', error);
        }
      }
    }
  }

  run(query, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(query, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this);
        }
      });
    });
  }

  get(query, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(query, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  all(query, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(query, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  close() {
    return new Promise((resolve) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) {
            console.error('Error closing database:', err);
          } else {
            console.log('Database connection closed');
          }
          resolve();
        });
      } else {
        resolve();
      }
    });
  }
}

// Singleton instance
const database = new Database();

const initializeDatabase = async () => {
  try {
    await database.connect();
    await database.createTables();
    return database;
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  }
};

module.exports = {
  database,
  initializeDatabase
};