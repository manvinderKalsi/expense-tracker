const pdfParse = require('pdf-parse');
const moment = require('moment');

class PDFProcessor {
  constructor() {
    // Common credit card statement patterns
    this.transactionPatterns = [
      // Chase pattern: 01/15 AMAZON.COM AMZN.COM/BILLWA -45.67
      /(\d{2}\/\d{2})\s+([^-]+?)\s+([-+]?\$?\d+\.\d{2})/g,
      
      // Bank of America pattern: 01/15/2024 AMAZON.COM -45.67
      /(\d{2}\/\d{2}\/\d{4})\s+([^-]+?)\s+([-+]?\$?\d+\.\d{2})/g,
      
      // American Express pattern: 01/15 45.67- AMAZON.COM
      /(\d{2}\/\d{2})\s+([-+]?\$?\d+\.\d{2})[-+]?\s+(.+)/g,
      
      // Citi pattern: 01/15/2024 AMAZON.COM $45.67
      /(\d{2}\/\d{2}\/\d{4})\s+(.+?)\s+\$?([-+]?\d+\.\d{2})/g,
      
      // Generic pattern with amount at end
      /(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s+(.+?)\s+([-+]?\$?\d+\.\d{2})$/gm,
      
      // Generic pattern with amount in middle
      /(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s+([-+]?\$?\d+\.\d{2})\s+(.+)$/gm
    ];

    this.dateFormats = [
      'MM/DD/YYYY',
      'MM/DD/YY',
      'MM/DD',
      'M/D/YYYY',
      'M/D/YY',
      'M/D'
    ];

    // Common prefixes to remove from descriptions
    this.cleanupPrefixes = [
      'PURCHASE AUTHORIZED ON',
      'ELECTRONIC WITHDRAWAL',
      'AUTOMATIC PAYMENT',
      'ONLINE PAYMENT',
      'DEBIT CARD PURCHASE',
      'CREDIT CARD PURCHASE',
      'ACH WITHDRAWAL',
      'CHECK CARD',
      'VISA PURCHASE',
      'MASTERCARD PURCHASE'
    ];
  }

  async extractTextFromPDF(buffer) {
    try {
      const data = await pdfParse(buffer);
      return data.text;
    } catch (error) {
      console.error('Error extracting PDF text:', error);
      throw new Error('Failed to extract text from PDF');
    }
  }

  parseTransactions(text, statementId) {
    const transactions = [];
    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    
    // Try each pattern
    for (const pattern of this.transactionPatterns) {
      pattern.lastIndex = 0; // Reset regex
      let match;
      
      while ((match = pattern.exec(text)) !== null) {
        const transaction = this.parseTransaction(match, statementId);
        if (transaction && this.isValidTransaction(transaction)) {
          // Check for duplicates
          const isDuplicate = transactions.some(t => 
            t.date === transaction.date && 
            t.description === transaction.description && 
            Math.abs(t.amount - transaction.amount) < 0.01
          );
          
          if (!isDuplicate) {
            transactions.push(transaction);
          }
        }
      }
    }

    // Fallback: try line-by-line parsing
    if (transactions.length === 0) {
      for (const line of lines) {
        const transaction = this.parseTransactionLine(line, statementId);
        if (transaction && this.isValidTransaction(transaction)) {
          transactions.push(transaction);
        }
      }
    }

    // Sort by date
    return transactions.sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  parseTransaction(match, statementId) {
    try {
      let date, description, amount;
      
      // Determine the order based on the match structure
      if (match.length === 4) {
        // Standard pattern: date, description, amount
        [, date, description, amount] = match;
      } else {
        return null;
      }

      // Clean and parse date
      const parsedDate = this.parseDate(date.trim());
      if (!parsedDate) return null;

      // Clean description
      description = this.cleanDescription(description.trim());
      if (!description) return null;

      // Parse amount
      const parsedAmount = this.parseAmount(amount.trim());
      if (parsedAmount === null) return null;

      // Extract merchant name
      const merchant = this.extractMerchant(description);

      return {
        date: parsedDate,
        description,
        amount: parsedAmount,
        merchant,
        statement_id: statementId,
        raw_text: match[0]
      };
    } catch (error) {
      console.error('Error parsing transaction:', error);
      return null;
    }
  }

  parseTransactionLine(line, statementId) {
    try {
      // Look for date patterns in the line
      const dateMatch = line.match(/\b(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\b/);
      if (!dateMatch) return null;

      const dateStr = dateMatch[1];
      const parsedDate = this.parseDate(dateStr);
      if (!parsedDate) return null;

      // Look for amount patterns
      const amountMatch = line.match(/([-+]?\$?\d+\.\d{2})/);
      if (!amountMatch) return null;

      const parsedAmount = this.parseAmount(amountMatch[1]);
      if (parsedAmount === null) return null;

      // Extract description (everything between date and amount)
      let description = line
        .replace(dateMatch[0], '')
        .replace(amountMatch[0], '')
        .trim();

      description = this.cleanDescription(description);
      if (!description) return null;

      const merchant = this.extractMerchant(description);

      return {
        date: parsedDate,
        description,
        amount: parsedAmount,
        merchant,
        statement_id: statementId,
        raw_text: line
      };
    } catch (error) {
      console.error('Error parsing transaction line:', error);
      return null;
    }
  }

  parseDate(dateStr) {
    try {
      const currentYear = new Date().getFullYear();
      
      for (const format of this.dateFormats) {
        let testDate = dateStr;
        
        // If no year provided, add current year
        if (format.includes('MM/DD') && !format.includes('YYYY') && !dateStr.includes('/20')) {
          testDate = `${dateStr}/${currentYear}`;
        }
        
        const parsed = moment(testDate, format.replace('MM/DD', 'M/D'), true);
        if (parsed.isValid()) {
          return parsed.format('YYYY-MM-DD');
        }
      }
      
      return null;
    } catch (error) {
      console.error('Error parsing date:', dateStr, error);
      return null;
    }
  }

  parseAmount(amountStr) {
    try {
      // Remove currency symbols and clean
      let cleanAmount = amountStr
        .replace(/[$,]/g, '')
        .replace(/\s/g, '')
        .trim();

      // Handle different negative indicators
      let isNegative = false;
      
      if (cleanAmount.includes('-') || cleanAmount.endsWith('CR') || cleanAmount.endsWith('DB')) {
        isNegative = true;
        cleanAmount = cleanAmount.replace(/[-CR|DB]/g, '');
      }

      // Handle parentheses (accounting format)
      if (cleanAmount.startsWith('(') && cleanAmount.endsWith(')')) {
        isNegative = true;
        cleanAmount = cleanAmount.slice(1, -1);
      }

      const amount = parseFloat(cleanAmount);
      
      if (isNaN(amount)) return null;
      
      // Most expenses should be negative, income positive
      return isNegative ? -Math.abs(amount) : amount;
    } catch (error) {
      console.error('Error parsing amount:', amountStr, error);
      return null;
    }
  }

  cleanDescription(description) {
    if (!description) return '';
    
    let cleaned = description
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase();

    // Remove common prefixes
    for (const prefix of this.cleanupPrefixes) {
      if (cleaned.startsWith(prefix)) {
        cleaned = cleaned.substring(prefix.length).trim();
        break;
      }
    }

    // Remove transaction IDs and reference numbers
    cleaned = cleaned
      .replace(/\b\d{10,}\b/g, '') // Long numbers
      .replace(/\bREF#?\s*\d+/gi, '') // Reference numbers
      .replace(/\bTXN#?\s*\d+/gi, '') // Transaction numbers
      .replace(/\b[A-Z0-9]{10,}\b/g, '') // Long alphanumeric codes
      .replace(/\s+/g, ' ')
      .trim();

    return cleaned || description.trim();
  }

  extractMerchant(description) {
    if (!description) return null;
    
    // Common merchant patterns
    const merchantPatterns = [
      // Website patterns
      /([A-Z0-9]+\.COM)/i,
      // Store locations
      /^([A-Z\s&]+?)\s+#?\d+/i,
      // General merchant name (first few words)
      /^([A-Z\s&]{3,30}?)(?:\s|$)/i
    ];

    for (const pattern of merchantPatterns) {
      const match = description.match(pattern);
      if (match && match[1]) {
        let merchant = match[1].trim();
        
        // Clean merchant name
        merchant = merchant
          .replace(/\s+/g, ' ')
          .replace(/[^\w\s&.-]/g, '')
          .trim();
          
        if (merchant.length >= 3 && merchant.length <= 50) {
          return merchant;
        }
      }
    }

    // Fallback: use first 3 words
    const words = description.split(' ').slice(0, 3);
    const fallback = words.join(' ').trim();
    
    return fallback.length >= 3 ? fallback : null;
  }

  isValidTransaction(transaction) {
    if (!transaction) return false;
    
    // Check required fields
    if (!transaction.date || !transaction.description || transaction.amount === null) {
      return false;
    }

    // Check date validity
    if (!moment(transaction.date).isValid()) {
      return false;
    }

    // Check amount is reasonable
    if (Math.abs(transaction.amount) > 100000) {
      return false;
    }

    // Check description length
    if (transaction.description.length < 3) {
      return false;
    }

    // Filter out common non-transaction lines
    const invalidPatterns = [
      /^(BALANCE|TOTAL|PAYMENT|CREDIT|STATEMENT|ACCOUNT)/i,
      /^(PREVIOUS|CURRENT|NEW|MINIMUM)/i,
      /^\d+$/,
      /^[^A-Za-z]*$/
    ];

    for (const pattern of invalidPatterns) {
      if (pattern.test(transaction.description)) {
        return false;
      }
    }

    return true;
  }

  // Extract statement metadata
  extractStatementInfo(text) {
    const info = {
      accountType: null,
      statementPeriod: null,
      accountNumber: null
    };

    try {
      // Extract account type
      const accountPatterns = [
        /CREDIT CARD/i,
        /CHECKING/i,
        /SAVINGS/i,
        /DEBIT CARD/i
      ];

      for (const pattern of accountPatterns) {
        if (pattern.test(text)) {
          info.accountType = pattern.source.replace(/[\/\\ig]/g, '').toLowerCase();
          break;
        }
      }

      // Extract statement period
      const periodMatch = text.match(/STATEMENT PERIOD[:\s]+(\d{1,2}\/\d{1,2}\/\d{2,4})\s*-\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/i);
      if (periodMatch) {
        info.statementPeriod = {
          start: periodMatch[1],
          end: periodMatch[2]
        };
      }

      // Extract account number (last 4 digits)
      const accountMatch = text.match(/ACCOUNT[\s#]*(\*+\d{4}|\d{4})/i);
      if (accountMatch) {
        info.accountNumber = accountMatch[1];
      }

      return info;
    } catch (error) {
      console.error('Error extracting statement info:', error);
      return info;
    }
  }
}

module.exports = new PDFProcessor();