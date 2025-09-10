const { database } = require('../models/database');

class ExpenseCategorizer {
  constructor() {
    this.categoryRules = new Map();
    this.merchantCategories = new Map();
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;
    
    try {
      await this.loadCategoriesFromDatabase();
      await this.loadMerchantMappings();
      this.initialized = true;
    } catch (error) {
      console.error('Error initializing categorizer:', error);
      throw error;
    }
  }

  async loadCategoriesFromDatabase() {
    try {
      const categories = await database.all('SELECT * FROM categories');
      
      for (const category of categories) {
        if (category.keywords) {
          const keywords = category.keywords.toLowerCase().split(',').map(k => k.trim());
          this.categoryRules.set(category.name, {
            id: category.id,
            keywords,
            color: category.color
          });
        }
      }
    } catch (error) {
      console.error('Error loading categories:', error);
      throw error;
    }
  }

  async loadMerchantMappings() {
    // Load known merchant-category mappings from past transactions
    try {
      const mappings = await database.all(`
        SELECT merchant, category, COUNT(*) as frequency
        FROM transactions 
        WHERE merchant IS NOT NULL AND category != 'uncategorized'
        GROUP BY merchant, category
        ORDER BY frequency DESC
      `);

      for (const mapping of mappings) {
        if (!this.merchantCategories.has(mapping.merchant)) {
          this.merchantCategories.set(mapping.merchant, mapping.category);
        }
      }
    } catch (error) {
      console.error('Error loading merchant mappings:', error);
    }
  }

  async categorizeTransaction(transaction) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      // 1. Check if merchant has a known category
      if (transaction.merchant && this.merchantCategories.has(transaction.merchant)) {
        return this.merchantCategories.get(transaction.merchant);
      }

      // 2. Use keyword matching on description and merchant
      const category = this.categorizeByKeywords(transaction);
      if (category !== 'uncategorized') {
        return category;
      }

      // 3. Use amount-based rules for certain types
      const amountBasedCategory = this.categorizeByAmount(transaction);
      if (amountBasedCategory !== 'uncategorized') {
        return amountBasedCategory;
      }

      return 'uncategorized';
    } catch (error) {
      console.error('Error categorizing transaction:', error);
      return 'uncategorized';
    }
  }

  categorizeByKeywords(transaction) {
    const textToAnalyze = [
      transaction.description || '',
      transaction.merchant || ''
    ].join(' ').toLowerCase();

    let bestMatch = null;
    let bestScore = 0;

    for (const [categoryName, categoryData] of this.categoryRules) {
      let score = 0;
      
      for (const keyword of categoryData.keywords) {
        if (textToAnalyze.includes(keyword)) {
          // Give higher score for longer, more specific keywords
          score += keyword.length * 2;
          
          // Boost score if keyword appears in merchant name
          if (transaction.merchant && transaction.merchant.toLowerCase().includes(keyword)) {
            score += 5;
          }
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestMatch = categoryName;
      }
    }

    return bestMatch || 'uncategorized';
  }

  categorizeByAmount(transaction) {
    const amount = Math.abs(transaction.amount);

    // Income detection
    if (transaction.amount > 0) {
      if (amount > 500) {
        return 'Income';
      }
    }

    // Expense patterns
    if (transaction.amount < 0) {
      // Large amounts might be rent/mortgage
      if (amount > 1000 && amount < 5000) {
        const description = transaction.description.toLowerCase();
        if (description.includes('rent') || description.includes('mortgage')) {
          return 'Housing';
        }
      }

      // Small amounts might be fees
      if (amount < 10) {
        const description = transaction.description.toLowerCase();
        if (description.includes('fee') || description.includes('charge')) {
          return 'Financial';
        }
      }
    }

    return 'uncategorized';
  }

  async categorizeBatch(transactions) {
    if (!this.initialized) {
      await this.initialize();
    }

    const results = [];
    
    for (const transaction of transactions) {
      const category = await this.categorizeTransaction(transaction);
      results.push({
        ...transaction,
        category
      });
    }

    return results;
  }

  async learnFromUserCorrection(transactionId, oldCategory, newCategory) {
    try {
      // Get the transaction details
      const transaction = await database.get(
        'SELECT * FROM transactions WHERE id = ?', 
        [transactionId]
      );

      if (!transaction) return;

      // Update merchant mapping if merchant exists
      if (transaction.merchant) {
        this.merchantCategories.set(transaction.merchant, newCategory);
      }

      // TODO: Implement more sophisticated learning
      // This could include updating keyword weights, learning new patterns, etc.
      
    } catch (error) {
      console.error('Error learning from user correction:', error);
    }
  }

  async suggestNewKeywords(category, description, merchant) {
    try {
      const words = [description, merchant]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .split(/\s+/)
        .filter(word => word.length > 2)
        .filter(word => !/^\d+$/.test(word)); // Filter out numbers

      // Find words that appear frequently with this category
      const suggestions = [];
      
      for (const word of words) {
        const count = await database.get(`
          SELECT COUNT(*) as count
          FROM transactions 
          WHERE category = ? AND (description LIKE ? OR merchant LIKE ?)
        `, [category, `%${word}%`, `%${word}%`]);

        if (count.count >= 2) { // Appears at least twice
          suggestions.push(word);
        }
      }

      return suggestions;
    } catch (error) {
      console.error('Error suggesting keywords:', error);
      return [];
    }
  }

  getAvailableCategories() {
    return Array.from(this.categoryRules.keys());
  }

  async addCustomCategory(name, keywords = [], color = '#6366f1') {
    try {
      await database.run(
        'INSERT INTO categories (name, keywords, color) VALUES (?, ?, ?)',
        [name, keywords.join(','), color]
      );

      // Update in-memory rules
      this.categoryRules.set(name, {
        keywords: keywords.map(k => k.toLowerCase()),
        color
      });

      return true;
    } catch (error) {
      console.error('Error adding custom category:', error);
      return false;
    }
  }

  async updateCategoryKeywords(categoryName, newKeywords) {
    try {
      const keywordStr = newKeywords.join(',');
      await database.run(
        'UPDATE categories SET keywords = ? WHERE name = ?',
        [keywordStr, categoryName]
      );

      // Update in-memory rules
      if (this.categoryRules.has(categoryName)) {
        const categoryData = this.categoryRules.get(categoryName);
        categoryData.keywords = newKeywords.map(k => k.toLowerCase());
      }

      return true;
    } catch (error) {
      console.error('Error updating category keywords:', error);
      return false;
    }
  }

  async getCategoryStats() {
    try {
      const stats = await database.all(`
        SELECT 
          category,
          COUNT(*) as transaction_count,
          SUM(ABS(amount)) as total_amount,
          AVG(ABS(amount)) as avg_amount
        FROM transactions 
        WHERE category != 'uncategorized'
        GROUP BY category
        ORDER BY total_amount DESC
      `);

      return stats;
    } catch (error) {
      console.error('Error getting category stats:', error);
      return [];
    }
  }

  async getUncategorizedTransactions(limit = 50) {
    try {
      const transactions = await database.all(`
        SELECT * FROM transactions 
        WHERE category = 'uncategorized'
        ORDER BY date DESC
        LIMIT ?
      `, [limit]);

      return transactions;
    } catch (error) {
      console.error('Error getting uncategorized transactions:', error);
      return [];
    }
  }

  // Refresh categorizer with latest data
  async refresh() {
    this.categoryRules.clear();
    this.merchantCategories.clear();
    this.initialized = false;
    await this.initialize();
  }
}

module.exports = new ExpenseCategorizer();