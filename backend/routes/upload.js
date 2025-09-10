const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs').promises;

const pdfProcessor = require('../services/pdfProcessor');
const categorizer = require('../services/categorizer');
const Transaction = require('../models/Transaction');
const { database } = require('../models/database');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.UPLOAD_MAX_SIZE) || 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  }
});

// Upload and process PDF statement
router.post('/statement', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const statementId = uuidv4();
    const filename = req.file.originalname;

    // Create statement record
    await database.run(`
      INSERT INTO statements (id, filename, status) 
      VALUES (?, ?, 'processing')
    `, [statementId, filename]);

    // Save file to disk for reference
    const uploadsDir = path.join(__dirname, '../uploads');
    await fs.mkdir(uploadsDir, { recursive: true });
    const filepath = path.join(uploadsDir, `${statementId}.pdf`);
    await fs.writeFile(filepath, req.file.buffer);

    // Process PDF in background
    processStatement(statementId, req.file.buffer)
      .catch(error => {
        console.error('Background processing error:', error);
        database.run(
          'UPDATE statements SET status = ?, error_message = ? WHERE id = ?',
          ['error', error.message, statementId]
        );
      });

    res.json({
      message: 'File uploaded successfully',
      statementId,
      filename,
      status: 'processing'
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ 
      error: 'Upload failed', 
      message: error.message 
    });
  }
});

// Background processing function
async function processStatement(statementId, buffer) {
  try {
    // Extract text from PDF
    const text = await pdfProcessor.extractTextFromPDF(buffer);
    
    // Parse transactions
    const parsedTransactions = pdfProcessor.parseTransactions(text, statementId);
    
    if (parsedTransactions.length === 0) {
      throw new Error('No transactions found in the PDF');
    }

    // Categorize transactions
    const categorizedTransactions = await categorizer.categorizeBatch(parsedTransactions);
    
    // Save transactions to database
    const savedTransactions = await Transaction.bulkCreate(categorizedTransactions);

    // Update statement status
    await database.run(`
      UPDATE statements 
      SET status = 'completed', processed_date = CURRENT_TIMESTAMP, transaction_count = ? 
      WHERE id = ?
    `, [savedTransactions.length, statementId]);

    console.log(`Processed ${savedTransactions.length} transactions for statement ${statementId}`);
  } catch (error) {
    console.error('Processing error:', error);
    await database.run(
      'UPDATE statements SET status = ?, error_message = ? WHERE id = ?',
      ['error', error.message, statementId]
    );
    throw error;
  }
}

// Check processing status
router.get('/status/:statementId', async (req, res) => {
  try {
    const { statementId } = req.params;
    
    const statement = await database.get(
      'SELECT * FROM statements WHERE id = ?',
      [statementId]
    );

    if (!statement) {
      return res.status(404).json({ error: 'Statement not found' });
    }

    res.json(statement);
  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({ error: 'Failed to check status' });
  }
});

// Get all uploaded statements
router.get('/statements', async (req, res) => {
  try {
    const statements = await database.all(`
      SELECT * FROM statements 
      ORDER BY upload_date DESC
    `);

    res.json(statements);
  } catch (error) {
    console.error('Error fetching statements:', error);
    res.status(500).json({ error: 'Failed to fetch statements' });
  }
});

// Delete a statement and its transactions
router.delete('/statement/:statementId', async (req, res) => {
  try {
    const { statementId } = req.params;

    // Delete transactions
    await database.run(
      'DELETE FROM transactions WHERE statement_id = ?',
      [statementId]
    );

    // Delete statement
    const result = await database.run(
      'DELETE FROM statements WHERE id = ?',
      [statementId]
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Statement not found' });
    }

    // Delete physical file
    try {
      const filepath = path.join(__dirname, '../uploads', `${statementId}.pdf`);
      await fs.unlink(filepath);
    } catch (fileError) {
      console.warn('Could not delete physical file:', fileError.message);
    }

    res.json({ message: 'Statement deleted successfully' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ error: 'Failed to delete statement' });
  }
});

// Reprocess a failed statement
router.post('/reprocess/:statementId', async (req, res) => {
  try {
    const { statementId } = req.params;

    // Check if statement exists
    const statement = await database.get(
      'SELECT * FROM statements WHERE id = ?',
      [statementId]
    );

    if (!statement) {
      return res.status(404).json({ error: 'Statement not found' });
    }

    // Read file from disk
    const filepath = path.join(__dirname, '../uploads', `${statementId}.pdf`);
    const buffer = await fs.readFile(filepath);

    // Reset statement status
    await database.run(
      'UPDATE statements SET status = ?, error_message = NULL WHERE id = ?',
      ['processing', statementId]
    );

    // Delete existing transactions for this statement
    await database.run(
      'DELETE FROM transactions WHERE statement_id = ?',
      [statementId]
    );

    // Reprocess
    processStatement(statementId, buffer)
      .catch(error => {
        console.error('Reprocessing error:', error);
        database.run(
          'UPDATE statements SET status = ?, error_message = ? WHERE id = ?',
          ['error', error.message, statementId]
        );
      });

    res.json({ message: 'Reprocessing started', statementId });
  } catch (error) {
    console.error('Reprocess error:', error);
    res.status(500).json({ error: 'Failed to reprocess statement' });
  }
});

// Error handling middleware
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: 'File too large',
        message: 'File size must be less than 10MB'
      });
    }
    return res.status(400).json({
      error: 'Upload error',
      message: error.message
    });
  }

  next(error);
});

module.exports = router;