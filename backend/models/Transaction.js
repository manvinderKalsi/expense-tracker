const { database } = require('./database');
const moment = require('moment');

class Transaction {
  constructor(data) {
    this.id = data.id;
    this.date = data.date;
    this.description = data.description;
    this.amount = data.amount;
    this.merchant = data.merchant;
    this.category = data.category || 'uncategorized';
    this.subcategory = data.subcategory;
    this.account_type = data.account_type;
    this.statement_id = data.statement_id;
    this.raw_text = data.raw_text;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  static async create(transactionData) {
    try {
      const {
        date,
        description,
        amount,
        merchant,
        category = 'uncategorized',
        subcategory,
        account_type,
        statement_id,
        raw_text
      } = transactionData;

      const result = await database.run(`
        INSERT INTO transactions (
          date, description, amount, merchant, category, subcategory,
          account_type, statement_id, raw_text, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `, [
        date, description, amount, merchant, category, subcategory,
        account_type, statement_id, raw_text
      ]);

      return await Transaction.findById(result.lastID);
    } catch (error) {
      console.error('Error creating transaction:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const row = await database.get('SELECT * FROM transactions WHERE id = ?', [id]);
      return row ? new Transaction(row) : null;
    } catch (error) {
      console.error('Error finding transaction by ID:', error);
      throw error;
    }
  }

  static async findAll(filters = {}) {
    try {
      let query = 'SELECT * FROM transactions';
      let params = [];
      let conditions = [];

      if (filters.category) {
        conditions.push('category = ?');
        params.push(filters.category);
      }

      if (filters.startDate) {
        conditions.push('date >= ?');
        params.push(filters.startDate);
      }

      if (filters.endDate) {
        conditions.push('date <= ?');
        params.push(filters.endDate);
      }

      if (filters.merchant) {
        conditions.push('merchant LIKE ?');
        params.push(`%${filters.merchant}%`);
      }

      if (filters.minAmount) {
        conditions.push('amount >= ?');
        params.push(filters.minAmount);
      }

      if (filters.maxAmount) {
        conditions.push('amount <= ?');
        params.push(filters.maxAmount);
      }

      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }

      query += ' ORDER BY date DESC';

      if (filters.limit) {
        query += ' LIMIT ?';
        params.push(filters.limit);
      }

      const rows = await database.all(query, params);
      return rows.map(row => new Transaction(row));
    } catch (error) {
      console.error('Error finding transactions:', error);
      throw error;
    }
  }

  static async update(id, updates) {
    try {
      const updateFields = [];
      const params = [];

      Object.keys(updates).forEach(key => {
        if (updates[key] !== undefined) {
          updateFields.push(`${key} = ?`);
          params.push(updates[key]);
        }
      });

      if (updateFields.length === 0) {
        throw new Error('No valid fields to update');
      }

      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      params.push(id);

      const query = `UPDATE transactions SET ${updateFields.join(', ')} WHERE id = ?`;
      await database.run(query, params);

      return await Transaction.findById(id);
    } catch (error) {
      console.error('Error updating transaction:', error);
      throw error;
    }
  }

  static async delete(id) {
    try {
      const result = await database.run('DELETE FROM transactions WHERE id = ?', [id]);
      return result.changes > 0;
    } catch (error) {
      console.error('Error deleting transaction:', error);
      throw error;
    }
  }

  static async bulkCreate(transactions) {
    try {
      const results = [];
      
      for (const transaction of transactions) {
        const created = await Transaction.create(transaction);
        results.push(created);
      }
      
      return results;
    } catch (error) {
      console.error('Error bulk creating transactions:', error);
      throw error;
    }
  }

  static async getMonthlyTotals(year) {
    try {
      const query = `
        SELECT 
          strftime('%Y-%m', date) as month,
          SUM(CASE WHEN amount < 0 THEN amount ELSE 0 END) as expenses,
          SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END) as income,
          SUM(amount) as net
        FROM transactions 
        WHERE strftime('%Y', date) = ?
        GROUP BY strftime('%Y-%m', date)
        ORDER BY month
      `;
      
      return await database.all(query, [year.toString()]);
    } catch (error) {
      console.error('Error getting monthly totals:', error);
      throw error;
    }
  }

  static async getCategoryTotals(startDate, endDate) {
    try {
      const query = `
        SELECT 
          category,
          SUM(ABS(amount)) as total,
          COUNT(*) as count
        FROM transactions 
        WHERE date >= ? AND date <= ? AND amount < 0
        GROUP BY category
        ORDER BY total DESC
      `;
      
      return await database.all(query, [startDate, endDate]);
    } catch (error) {
      console.error('Error getting category totals:', error);
      throw error;
    }
  }

  static async getTopMerchants(startDate, endDate, limit = 10) {
    try {
      const query = `
        SELECT 
          merchant,
          SUM(ABS(amount)) as total,
          COUNT(*) as count
        FROM transactions 
        WHERE date >= ? AND date <= ? AND amount < 0 AND merchant IS NOT NULL
        GROUP BY merchant
        ORDER BY total DESC
        LIMIT ?
      `;
      
      return await database.all(query, [startDate, endDate, limit]);
    } catch (error) {
      console.error('Error getting top merchants:', error);
      throw error;
    }
  }

  static async getYearOverYearComparison(category = null) {
    try {
      let query = `
        SELECT 
          strftime('%Y', date) as year,
          strftime('%m', date) as month,
          SUM(ABS(amount)) as total
        FROM transactions 
        WHERE amount < 0
      `;
      
      let params = [];
      
      if (category) {
        query += ' AND category = ?';
        params.push(category);
      }
      
      query += `
        GROUP BY strftime('%Y', date), strftime('%m', date)
        ORDER BY year, month
      `;
      
      return await database.all(query, params);
    } catch (error) {
      console.error('Error getting year over year comparison:', error);
      throw error;
    }
  }

  static async searchTransactions(searchTerm, filters = {}) {
    try {
      let query = `
        SELECT * FROM transactions 
        WHERE (description LIKE ? OR merchant LIKE ?)
      `;
      
      let params = [`%${searchTerm}%`, `%${searchTerm}%`];

      if (filters.category) {
        query += ' AND category = ?';
        params.push(filters.category);
      }

      if (filters.startDate) {
        query += ' AND date >= ?';
        params.push(filters.startDate);
      }

      if (filters.endDate) {
        query += ' AND date <= ?';
        params.push(filters.endDate);
      }

      query += ' ORDER BY date DESC';

      if (filters.limit) {
        query += ' LIMIT ?';
        params.push(filters.limit);
      }

      const rows = await database.all(query, params);
      return rows.map(row => new Transaction(row));
    } catch (error) {
      console.error('Error searching transactions:', error);
      throw error;
    }
  }

  // Instance methods
  async save() {
    if (this.id) {
      return await Transaction.update(this.id, this.toObject());
    } else {
      return await Transaction.create(this.toObject());
    }
  }

  async updateCategory(category, subcategory = null) {
    try {
      const updates = { category };
      if (subcategory) updates.subcategory = subcategory;
      
      return await Transaction.update(this.id, updates);
    } catch (error) {
      console.error('Error updating transaction category:', error);
      throw error;
    }
  }

  toObject() {
    return {
      id: this.id,
      date: this.date,
      description: this.description,
      amount: this.amount,
      merchant: this.merchant,
      category: this.category,
      subcategory: this.subcategory,
      account_type: this.account_type,
      statement_id: this.statement_id,
      raw_text: this.raw_text,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }

  toJSON() {
    return this.toObject();
  }
}

module.exports = Transaction;