import React, { useState } from 'react';
import { useQuery } from 'react-query';
import styled from 'styled-components';
import { FiSearch, FiFilter, FiDownload, FiEdit3 } from 'react-icons/fi';
import { transactionAPI } from '../services/api';

const TransactionsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
`;

const PageHeader = styled.div`
  display: flex;
  justify-content: between;
  align-items: center;
  gap: 1rem;
  
  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
  }
`;

const PageTitle = styled.h1`
  font-size: 2rem;
  font-weight: 700;
  color: #1f2937;
  margin: 0;
`;

const SearchFilters = styled.div`
  display: flex;
  gap: 1rem;
  flex: 1;
  max-width: 600px;
  
  @media (max-width: 768px) {
    flex-direction: column;
  }
`;

const SearchInput = styled.input`
  flex: 1;
  padding: 0.75rem 1rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  
  &:focus {
    outline: none;
    border-color: #6366f1;
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
  }
`;

const FilterSelect = styled.select`
  padding: 0.75rem 1rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  background: white;
  
  &:focus {
    outline: none;
    border-color: #6366f1;
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
  }
`;

const ExportButton = styled.button`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  background-color: #6366f1;
  color: white;
  border: none;
  border-radius: 0.5rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
  
  &:hover {
    background-color: #5145cd;
  }
`;

const TransactionsTable = styled.div`
  background: white;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border: 1px solid #e5e7eb;
  overflow: hidden;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
`;

const TableHeader = styled.thead`
  background-color: #f9fafb;
`;

const TableHeaderCell = styled.th`
  padding: 1rem;
  text-align: left;
  font-weight: 600;
  color: #374151;
  border-bottom: 1px solid #e5e7eb;
  font-size: 0.875rem;
  cursor: pointer;
  
  &:hover {
    background-color: #f3f4f6;
  }
`;

const TableRow = styled.tr`
  &:hover {
    background-color: #f9fafb;
  }
`;

const TableCell = styled.td`
  padding: 1rem;
  border-bottom: 1px solid #e5e7eb;
  color: #374151;
  vertical-align: top;
`;

const CategoryBadge = styled.span`
  display: inline-block;
  padding: 0.25rem 0.75rem;
  background-color: #e0e7ff;
  color: #3730a3;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: capitalize;
`;

const AmountCell = styled(TableCell)`
  font-weight: 600;
  color: ${props => props.amount > 0 ? '#10b981' : '#ef4444'};
`;

const Pagination = styled.div`
  display: flex;
  justify-content: between;
  align-items: center;
  padding: 1rem;
  border-top: 1px solid #e5e7eb;
  background-color: #f9fafb;
`;

const PaginationInfo = styled.div`
  font-size: 0.875rem;
  color: #6b7280;
`;

const LoadingState = styled.div`
  text-align: center;
  padding: 3rem 2rem;
  color: #6b7280;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 3rem 2rem;
  color: #6b7280;
`;

const Transactions = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortField, setSortField] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');

  const { data: transactions, isLoading, error } = useQuery(
    ['transactions', searchTerm, categoryFilter, sortField, sortOrder],
    () => transactionAPI.getAll({
      search: searchTerm,
      category: categoryFilter,
      limit: 100
    }),
    {
      keepPreviousData: true,
      staleTime: 30 * 1000 // 30 seconds
    }
  );

  const categories = [
    'Food & Dining', 'Transportation', 'Shopping', 'Entertainment',
    'Utilities', 'Healthcare', 'Education', 'Travel', 'Financial',
    'Home & Garden', 'Personal Care', 'Income'
  ];

  const handleExport = async () => {
    try {
      const response = await transactionAPI.exportCSV({
        search: searchTerm,
        category: categoryFilter
      });
      
      // Create blob and download
      const blob = new Blob([response], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'transactions.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Export error:', error);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Math.abs(amount));
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (isLoading) {
    return (
      <TransactionsContainer>
        <PageTitle>Transactions</PageTitle>
        <TransactionsTable>
          <LoadingState>Loading transactions...</LoadingState>
        </TransactionsTable>
      </TransactionsContainer>
    );
  }

  if (error) {
    return (
      <TransactionsContainer>
        <PageTitle>Transactions</PageTitle>
        <TransactionsTable>
          <EmptyState>Error loading transactions: {error.message}</EmptyState>
        </TransactionsTable>
      </TransactionsContainer>
    );
  }

  return (
    <TransactionsContainer>
      <PageHeader>
        <PageTitle>Transactions</PageTitle>
        
        <SearchFilters>
          <SearchInput
            type="text"
            placeholder="Search transactions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          
          <FilterSelect
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map(category => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </FilterSelect>
        </SearchFilters>
        
        <ExportButton onClick={handleExport}>
          <FiDownload size={16} />
          Export CSV
        </ExportButton>
      </PageHeader>

      <TransactionsTable>
        {transactions && transactions.transactions.length > 0 ? (
          <>
            <Table>
              <TableHeader>
                <tr>
                  <TableHeaderCell onClick={() => setSortField('date')}>
                    Date
                  </TableHeaderCell>
                  <TableHeaderCell onClick={() => setSortField('description')}>
                    Description
                  </TableHeaderCell>
                  <TableHeaderCell onClick={() => setSortField('merchant')}>
                    Merchant
                  </TableHeaderCell>
                  <TableHeaderCell onClick={() => setSortField('category')}>
                    Category
                  </TableHeaderCell>
                  <TableHeaderCell onClick={() => setSortField('amount')}>
                    Amount
                  </TableHeaderCell>
                </tr>
              </TableHeader>
              <tbody>
                {transactions.transactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell>
                      {formatDate(transaction.date)}
                    </TableCell>
                    <TableCell>
                      <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>
                        {transaction.description}
                      </div>
                      {transaction.account_type && (
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                          {transaction.account_type}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {transaction.merchant || '-'}
                    </TableCell>
                    <TableCell>
                      <CategoryBadge>
                        {transaction.category}
                      </CategoryBadge>
                    </TableCell>
                    <AmountCell amount={transaction.amount}>
                      {transaction.amount > 0 ? '+' : ''}
                      {formatCurrency(transaction.amount)}
                    </AmountCell>
                  </TableRow>
                ))}
              </tbody>
            </Table>
            
            <Pagination>
              <PaginationInfo>
                Showing {transactions.transactions.length} of {transactions.count} transactions
              </PaginationInfo>
            </Pagination>
          </>
        ) : (
          <EmptyState>
            <div style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '0.5rem' }}>
              No transactions found
            </div>
            <div>
              {searchTerm || categoryFilter 
                ? 'Try adjusting your search or filters.'
                : 'Upload a PDF statement to get started.'
              }
            </div>
          </EmptyState>
        )}
      </TransactionsTable>
    </TransactionsContainer>
  );
};

export default Transactions;