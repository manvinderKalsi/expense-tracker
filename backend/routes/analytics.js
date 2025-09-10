const express = require('express');
const Joi = require('joi');
const Transaction = require('../models/Transaction');
const categorizer = require('../services/categorizer');
const moment = require('moment');

const router = express.Router();

// Validation schemas
const analyticsFiltersSchema = Joi.object({
  year: Joi.number().integer().min(2000).max(2100),
  startDate: Joi.string(),
  endDate: Joi.string(),
  category: Joi.string(),
  period: Joi.string().valid('month', 'quarter', 'year')
});

// Get monthly spending trends
router.get('/trends/monthly', async (req, res) => {
  try {
    const { error, value } = analyticsFiltersSchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: 'Invalid parameters',
        details: error.details.map(d => d.message)
      });
    }

    const year = value.year || new Date().getFullYear();
    const monthlyData = await Transaction.getMonthlyTotals(year);

    // Fill in missing months with zero values
    const fullYearData = [];
    for (let month = 1; month <= 12; month++) {
      const monthStr = `${year}-${month.toString().padStart(2, '0')}`;
      const existing = monthlyData.find(d => d.month === monthStr);
      
      fullYearData.push({
        month: monthStr,
        expenses: existing ? Math.abs(existing.expenses) : 0,
        income: existing ? existing.income : 0,
        net: existing ? existing.net : 0,
        monthName: moment(monthStr, 'YYYY-MM').format('MMM YYYY')
      });
    }

    res.json({
      year,
      data: fullYearData,
      summary: {
        totalExpenses: fullYearData.reduce((sum, d) => sum + d.expenses, 0),
        totalIncome: fullYearData.reduce((sum, d) => sum + d.income, 0),
        avgMonthlyExpenses: fullYearData.reduce((sum, d) => sum + d.expenses, 0) / 12
      }
    });
  } catch (error) {
    console.error('Error fetching monthly trends:', error);
    res.status(500).json({ error: 'Failed to fetch monthly trends' });
  }
});

// Get category breakdown
router.get('/categories', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const start = startDate || moment().startOf('month').format('YYYY-MM-DD');
    const end = endDate || moment().endOf('month').format('YYYY-MM-DD');

    const categoryData = await Transaction.getCategoryTotals(start, end);

    const total = categoryData.reduce((sum, cat) => sum + cat.total, 0);

    const categoriesWithPercentage = categoryData.map(cat => ({
      ...cat,
      percentage: total > 0 ? ((cat.total / total) * 100).toFixed(1) : 0
    }));

    res.json({
      period: { startDate: start, endDate: end },
      categories: categoriesWithPercentage,
      totalExpenses: total,
      categoryCount: categoryData.length
    });
  } catch (error) {
    console.error('Error fetching category breakdown:', error);
    res.status(500).json({ error: 'Failed to fetch category breakdown' });
  }
});

// Get top merchants
router.get('/merchants/top', async (req, res) => {
  try {
    const { startDate, endDate, limit = 10 } = req.query;
    
    const start = startDate || moment().startOf('month').format('YYYY-MM-DD');
    const end = endDate || moment().endOf('month').format('YYYY-MM-DD');

    const merchants = await Transaction.getTopMerchants(start, end, parseInt(limit));

    res.json({
      period: { startDate: start, endDate: end },
      merchants,
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('Error fetching top merchants:', error);
    res.status(500).json({ error: 'Failed to fetch top merchants' });
  }
});

// Get year-over-year comparison
router.get('/comparison/year-over-year', async (req, res) => {
  try {
    const { category } = req.query;
    
    const data = await Transaction.getYearOverYearComparison(category);
    
    // Group by year and month for easier visualization
    const grouped = {};
    data.forEach(item => {
      if (!grouped[item.year]) {
        grouped[item.year] = {};
      }
      grouped[item.year][item.month] = item.total;
    });

    // Convert to array format suitable for charts
    const comparison = [];
    const years = Object.keys(grouped).sort();
    const months = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

    months.forEach(month => {
      const monthData = {
        month: moment(month, 'MM').format('MMM'),
        monthNumber: month
      };
      
      years.forEach(year => {
        monthData[year] = grouped[year] ? (grouped[year][month] || 0) : 0;
      });
      
      comparison.push(monthData);
    });

    res.json({
      category: category || 'All Categories',
      years,
      comparison
    });
  } catch (error) {
    console.error('Error fetching year-over-year comparison:', error);
    res.status(500).json({ error: 'Failed to fetch year-over-year comparison' });
  }
});

// Get spending insights and patterns
router.get('/insights', async (req, res) => {
  try {
    const currentMonth = moment().format('YYYY-MM');
    const lastMonth = moment().subtract(1, 'month').format('YYYY-MM');
    const currentYear = moment().year();
    const lastYear = currentYear - 1;

    // Get current and previous month data
    const [currentMonthData, lastMonthData] = await Promise.all([
      Transaction.getMonthlyTotals(currentYear),
      Transaction.getMonthlyTotals(lastYear)
    ]);

    const thisMonth = currentMonthData.find(d => d.month === currentMonth);
    const prevMonth = currentMonthData.find(d => d.month === lastMonth);

    // Calculate month-over-month change
    const monthlyChange = thisMonth && prevMonth 
      ? ((Math.abs(thisMonth.expenses) - Math.abs(prevMonth.expenses)) / Math.abs(prevMonth.expenses)) * 100
      : 0;

    // Get category stats
    const categoryStats = await categorizer.getCategoryStats();

    // Get recent high-spending days
    const highSpendingDays = await Transaction.findAll({
      startDate: moment().subtract(30, 'days').format('YYYY-MM-DD'),
      endDate: moment().format('YYYY-MM-DD'),
      limit: 1000
    });

    const dailySpending = {};
    highSpendingDays
      .filter(t => t.amount < 0)
      .forEach(t => {
        const date = t.date;
        if (!dailySpending[date]) {
          dailySpending[date] = 0;
        }
        dailySpending[date] += Math.abs(t.amount);
      });

    const sortedDays = Object.entries(dailySpending)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([date, amount]) => ({ date, amount }));

    // Calculate insights
    const insights = [];

    if (monthlyChange > 20) {
      insights.push({
        type: 'warning',
        title: 'Spending Increase',
        message: `Your spending increased by ${monthlyChange.toFixed(1)}% compared to last month`
      });
    } else if (monthlyChange < -20) {
      insights.push({
        type: 'positive',
        title: 'Great Progress!',
        message: `Your spending decreased by ${Math.abs(monthlyChange).toFixed(1)}% compared to last month`
      });
    }

    // Find top spending category
    if (categoryStats.length > 0) {
      const topCategory = categoryStats[0];
      insights.push({
        type: 'info',
        title: 'Top Spending Category',
        message: `${topCategory.category} accounts for $${topCategory.total_amount.toFixed(2)} of your expenses`
      });
    }

    res.json({
      monthlyChange: monthlyChange.toFixed(1),
      currentMonthExpenses: thisMonth ? Math.abs(thisMonth.expenses) : 0,
      previousMonthExpenses: prevMonth ? Math.abs(prevMonth.expenses) : 0,
      topCategories: categoryStats.slice(0, 3),
      highSpendingDays: sortedDays,
      insights
    });
  } catch (error) {
    console.error('Error generating insights:', error);
    res.status(500).json({ error: 'Failed to generate insights' });
  }
});

// Get budget vs actual spending
router.get('/budget', async (req, res) => {
  try {
    const { month, year } = req.query;
    
    const targetMonth = month || moment().format('MM');
    const targetYear = year || moment().format('YYYY');
    
    const startDate = `${targetYear}-${targetMonth}-01`;
    const endDate = moment(startDate).endOf('month').format('YYYY-MM-DD');

    const categoryTotals = await Transaction.getCategoryTotals(startDate, endDate);
    
    // Default budgets (could be stored in database)
    const defaultBudgets = {
      'Food & Dining': 600,
      'Transportation': 300,
      'Shopping': 400,
      'Entertainment': 200,
      'Utilities': 250,
      'Healthcare': 150,
      'Travel': 300,
      'Personal Care': 100,
      'Other': 200
    };

    const budgetComparison = Object.entries(defaultBudgets).map(([category, budget]) => {
      const actual = categoryTotals.find(c => c.category === category);
      const spent = actual ? actual.total : 0;
      const remaining = budget - spent;
      const percentage = budget > 0 ? (spent / budget) * 100 : 0;

      return {
        category,
        budget,
        spent: spent,
        remaining,
        percentage: percentage.toFixed(1),
        status: percentage > 100 ? 'over' : percentage > 80 ? 'warning' : 'good'
      };
    });

    const totalBudget = Object.values(defaultBudgets).reduce((sum, b) => sum + b, 0);
    const totalSpent = categoryTotals.reduce((sum, c) => sum + c.total, 0);

    res.json({
      month: targetMonth,
      year: targetYear,
      totalBudget,
      totalSpent,
      totalRemaining: totalBudget - totalSpent,
      categories: budgetComparison
    });
  } catch (error) {
    console.error('Error fetching budget data:', error);
    res.status(500).json({ error: 'Failed to fetch budget data' });
  }
});

// Get daily spending pattern
router.get('/patterns/daily', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    
    const startDate = moment().subtract(days, 'days').format('YYYY-MM-DD');
    const endDate = moment().format('YYYY-MM-DD');

    const transactions = await Transaction.findAll({
      startDate,
      endDate,
      limit: 10000
    });

    const dailyData = {};
    
    // Initialize all days with zero
    for (let i = 0; i < days; i++) {
      const date = moment().subtract(i, 'days').format('YYYY-MM-DD');
      dailyData[date] = {
        date,
        expenses: 0,
        income: 0,
        transactionCount: 0
      };
    }

    // Aggregate transactions by day
    transactions.forEach(t => {
      if (dailyData[t.date]) {
        if (t.amount < 0) {
          dailyData[t.date].expenses += Math.abs(t.amount);
        } else {
          dailyData[t.date].income += t.amount;
        }
        dailyData[t.date].transactionCount++;
      }
    });

    const sortedData = Object.values(dailyData)
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .map(d => ({
        ...d,
        dayOfWeek: moment(d.date).format('dddd'),
        formatted: moment(d.date).format('MMM DD')
      }));

    res.json({
      period: { startDate, endDate, days },
      dailySpending: sortedData,
      averageDailyExpenses: sortedData.reduce((sum, d) => sum + d.expenses, 0) / days
    });
  } catch (error) {
    console.error('Error fetching daily patterns:', error);
    res.status(500).json({ error: 'Failed to fetch daily patterns' });
  }
});

module.exports = router;