const express = require('express');
const Joi = require('joi');
const Transaction = require('../models/Transaction');
const categorizer = require('../services/categorizer');

const router = express.Router();

// Validation schemas
const transactionSchema = Joi.object({
  date: Joi.string().required(),
  description: Joi.string().required().min(1).max(500),
  amount: Joi.number().required(),
  merchant: Joi.string().allow(null).max(100),
  category: Joi.string().max(50),
  subcategory: Joi.string().allow(null).max(50),
  account_type: Joi.string().allow(null).max(20)
});

const updateSchema = Joi.object({
  date: Joi.string(),
  description: Joi.string().min(1).max(500),
  amount: Joi.number(),
  merchant: Joi.string().allow(null).max(100),
  category: Joi.string().max(50),
  subcategory: Joi.string().allow(null).max(50),
  account_type: Joi.string().allow(null).max(20)
}).min(1);

const filtersSchema = Joi.object({
  category: Joi.string(),
  startDate: Joi.string(),
  endDate: Joi.string(),
  merchant: Joi.string(),
  minAmount: Joi.number(),
  maxAmount: Joi.number(),
  limit: Joi.number().min(1).max(1000),
  search: Joi.string().max(100)
});

// Get all transactions with filtering
router.get('/', async (req, res) => {
  try {
    const { error, value } = filtersSchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: 'Invalid filters',
        details: error.details.map(d => d.message)
      });
    }

    const { search, ...filters } = value;

    let transactions;
    if (search) {
      transactions = await Transaction.searchTransactions(search, filters);
    } else {
      transactions = await Transaction.findAll(filters);
    }

    res.json({
      transactions,
      count: transactions.length,
      filters: value
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// Get single transaction
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!Number.isInteger(Number(id))) {
      return res.status(400).json({ error: 'Invalid transaction ID' });
    }

    const transaction = await Transaction.findById(parseInt(id));
    
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    res.json(transaction);
  } catch (error) {
    console.error('Error fetching transaction:', error);
    res.status(500).json({ error: 'Failed to fetch transaction' });
  }
});

// Create new transaction
router.post('/', async (req, res) => {
  try {
    const { error, value } = transactionSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Invalid transaction data',
        details: error.details.map(d => d.message)
      });
    }

    // Auto-categorize if no category provided
    if (!value.category || value.category === 'uncategorized') {
      value.category = await categorizer.categorizeTransaction(value);
    }

    const transaction = await Transaction.create(value);
    res.status(201).json(transaction);
  } catch (error) {
    console.error('Error creating transaction:', error);
    res.status(500).json({ error: 'Failed to create transaction' });
  }
});

// Update transaction
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!Number.isInteger(Number(id))) {
      return res.status(400).json({ error: 'Invalid transaction ID' });
    }

    const { error, value } = updateSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Invalid update data',
        details: error.details.map(d => d.message)
      });
    }

    const transaction = await Transaction.update(parseInt(id), value);
    
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    // If category was manually changed, learn from it
    if (value.category && req.body.manualCategoryChange) {
      await categorizer.learnFromUserCorrection(
        parseInt(id), 
        req.body.oldCategory, 
        value.category
      );
    }

    res.json(transaction);
  } catch (error) {
    console.error('Error updating transaction:', error);
    res.status(500).json({ error: 'Failed to update transaction' });
  }
});

// Update transaction category
router.patch('/:id/category', async (req, res) => {
  try {
    const { id } = req.params;
    const { category, subcategory } = req.body;
    
    if (!Number.isInteger(Number(id))) {
      return res.status(400).json({ error: 'Invalid transaction ID' });
    }

    if (!category) {
      return res.status(400).json({ error: 'Category is required' });
    }

    const transaction = await Transaction.findById(parseInt(id));
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    const oldCategory = transaction.category;
    const updatedTransaction = await transaction.updateCategory(category, subcategory);

    // Learn from manual categorization
    await categorizer.learnFromUserCorrection(parseInt(id), oldCategory, category);

    res.json(updatedTransaction);
  } catch (error) {
    console.error('Error updating transaction category:', error);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

// Delete transaction
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!Number.isInteger(Number(id))) {
      return res.status(400).json({ error: 'Invalid transaction ID' });
    }

    const success = await Transaction.delete(parseInt(id));
    
    if (!success) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    res.json({ message: 'Transaction deleted successfully' });
  } catch (error) {
    console.error('Error deleting transaction:', error);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

// Bulk update categories
router.patch('/bulk/categorize', async (req, res) => {
  try {
    const { transactionIds, category, subcategory } = req.body;

    if (!Array.isArray(transactionIds) || transactionIds.length === 0) {
      return res.status(400).json({ error: 'Transaction IDs array is required' });
    }

    if (!category) {
      return res.status(400).json({ error: 'Category is required' });
    }

    const results = [];
    const errors = [];

    for (const id of transactionIds) {
      try {
        const transaction = await Transaction.findById(id);
        if (transaction) {
          const oldCategory = transaction.category;
          const updated = await transaction.updateCategory(category, subcategory);
          
          // Learn from manual categorization
          await categorizer.learnFromUserCorrection(id, oldCategory, category);
          
          results.push(updated);
        } else {
          errors.push({ id, error: 'Transaction not found' });
        }
      } catch (error) {
        errors.push({ id, error: error.message });
      }
    }

    res.json({
      success: results.length,
      errors: errors.length,
      updated: results,
      failed: errors
    });
  } catch (error) {
    console.error('Error bulk updating categories:', error);
    res.status(500).json({ error: 'Failed to bulk update categories' });
  }
});

// Auto-categorize uncategorized transactions
router.post('/auto-categorize', async (req, res) => {
  try {
    const { limit = 100 } = req.body;

    const uncategorized = await categorizer.getUncategorizedTransactions(limit);
    const results = [];

    for (const transaction of uncategorized) {
      try {
        const category = await categorizer.categorizeTransaction(transaction);
        if (category !== 'uncategorized') {
          const updated = await Transaction.update(transaction.id, { category });
          results.push(updated);
        }
      } catch (error) {
        console.error(`Error categorizing transaction ${transaction.id}:`, error);
      }
    }

    res.json({
      message: `Auto-categorized ${results.length} transactions`,
      categorized: results.length,
      total: uncategorized.length
    });
  } catch (error) {
    console.error('Error auto-categorizing transactions:', error);
    res.status(500).json({ error: 'Failed to auto-categorize transactions' });
  }
});

// Export transactions to CSV
router.get('/export/csv', async (req, res) => {
  try {
    const { error, value } = filtersSchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: 'Invalid filters',
        details: error.details.map(d => d.message)
      });
    }

    const transactions = await Transaction.findAll(value);

    // Create CSV content
    const headers = 'Date,Description,Amount,Category,Merchant,Account Type\n';
    const csvContent = transactions.map(t => 
      `"${t.date}","${t.description}","${t.amount}","${t.category}","${t.merchant || ''}","${t.account_type || ''}"`
    ).join('\n');

    const csv = headers + csvContent;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"');
    res.send(csv);
  } catch (error) {
    console.error('Error exporting transactions:', error);
    res.status(500).json({ error: 'Failed to export transactions' });
  }
});

module.exports = router;