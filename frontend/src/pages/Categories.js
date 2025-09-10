import React, { useState } from 'react';
import { useQuery, useQueryClient } from 'react-query';
import styled from 'styled-components';
import { FiEdit3, FiTrash2, FiPlus } from 'react-icons/fi';
import toast from 'react-hot-toast';

import { transactionAPI } from '../services/api';

const CategoriesContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2rem;
`;

const PageTitle = styled.h1`
  font-size: 2rem;
  font-weight: 700;
  color: #1f2937;
  margin: 0;
`;

const Section = styled.div`
  background: white;
  padding: 2rem;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border: 1px solid #e5e7eb;
`;

const SectionTitle = styled.h2`
  font-size: 1.5rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 1.5rem 0;
`;

const CategoriesGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
`;

const CategoryCard = styled.div`
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  padding: 1.5rem;
  transition: all 0.2s;
  
  &:hover {
    border-color: #d1d5db;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  }
`;

const CategoryHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
`;

const CategoryName = styled.h3`
  font-size: 1.125rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
`;

const CategoryActions = styled.div`
  display: flex;
  gap: 0.5rem;
`;

const ActionButton = styled.button`
  padding: 0.5rem;
  border: none;
  background: none;
  border-radius: 0.375rem;
  cursor: pointer;
  color: #6b7280;
  transition: all 0.2s;
  
  &:hover {
    background-color: #e5e7eb;
    color: #374151;
  }
  
  &.danger:hover {
    background-color: #fee2e2;
    color: #dc2626;
  }
`;

const CategoryStats = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-bottom: 1rem;
`;

const StatItem = styled.div`
  text-align: center;
`;

const StatValue = styled.div`
  font-size: 1.5rem;
  font-weight: 700;
  color: #1f2937;
`;

const StatLabel = styled.div`
  font-size: 0.75rem;
  color: #6b7280;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
`;

const TransactionsList = styled.div`
  max-height: 200px;
  overflow-y: auto;
`;

const TransactionItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 0;
  border-bottom: 1px solid #e5e7eb;
  
  &:last-child {
    border-bottom: none;
  }
`;

const TransactionDescription = styled.div`
  font-weight: 600;
  color: #374151;
  font-size: 0.875rem;
`;

const TransactionAmount = styled.div`
  font-weight: 600;
  color: #ef4444;
  font-size: 0.875rem;
`;

const UncategorizedSection = styled(Section)`
  border-left: 4px solid #f59e0b;
`;

const AutoCategorizeButton = styled.button`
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
  margin-bottom: 1rem;
  
  &:hover {
    background-color: #5145cd;
  }
  
  &:disabled {
    background-color: #9ca3af;
    cursor: not-allowed;
  }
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

const Categories = () => {
  const queryClient = useQueryClient();
  const [isAutoCategorizing, setIsAutoCategorizing] = useState(false);

  // Fetch all transactions grouped by category
  const { data: transactions, isLoading } = useQuery(
    'allTransactions',
    () => transactionAPI.getAll({ limit: 1000 }),
    { staleTime: 2 * 60 * 1000 }
  );

  // Group transactions by category
  const categorizedTransactions = transactions ? 
    transactions.transactions.reduce((acc, transaction) => {
      const category = transaction.category || 'uncategorized';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(transaction);
      return acc;
    }, {}) : {};

  const handleAutoCategorize = async () => {
    setIsAutoCategorizing(true);
    try {
      const result = await transactionAPI.autoCategorize(100);
      toast.success(`Auto-categorized ${result.categorized} transactions`);
      queryClient.invalidateQueries('allTransactions');
    } catch (error) {
      console.error('Auto-categorize error:', error);
      toast.error('Failed to auto-categorize transactions');
    } finally {
      setIsAutoCategorizing(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Math.abs(amount));
  };

  const getCategoryStats = (transactions) => {
    const expenses = transactions.filter(t => t.amount < 0);
    const total = expenses.reduce((sum, t) => sum + Math.abs(t.amount), 0);
    return {
      count: expenses.length,
      total
    };
  };

  if (isLoading) {
    return (
      <CategoriesContainer>
        <PageTitle>Categories</PageTitle>
        <Section>
          <LoadingState>Loading categories...</LoadingState>
        </Section>
      </CategoriesContainer>
    );
  }

  const uncategorized = categorizedTransactions.uncategorized || [];
  const categorizedData = Object.entries(categorizedTransactions)
    .filter(([category]) => category !== 'uncategorized')
    .sort(([,a], [,b]) => {
      const statsA = getCategoryStats(a);
      const statsB = getCategoryStats(b);
      return statsB.total - statsA.total;
    });

  return (
    <CategoriesContainer>
      <PageTitle>Categories</PageTitle>
      
      {/* Uncategorized Transactions */}
      {uncategorized.length > 0 && (
        <UncategorizedSection>
          <SectionTitle>Uncategorized Transactions ({uncategorized.length})</SectionTitle>
          
          <AutoCategorizeButton 
            onClick={handleAutoCategorize}
            disabled={isAutoCategorizing}
          >
            {isAutoCategorizing ? 'Processing...' : 'Auto-Categorize All'}
          </AutoCategorizeButton>
          
          <TransactionsList>
            {uncategorized.slice(0, 10).map((transaction) => (
              <TransactionItem key={transaction.id}>
                <div>
                  <TransactionDescription>
                    {transaction.description}
                  </TransactionDescription>
                  <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                    {transaction.merchant || 'Unknown merchant'} • {transaction.date}
                  </div>
                </div>
                <TransactionAmount>
                  {formatCurrency(transaction.amount)}
                </TransactionAmount>
              </TransactionItem>
            ))}
            {uncategorized.length > 10 && (
              <div style={{ textAlign: 'center', padding: '1rem', color: '#6b7280' }}>
                +{uncategorized.length - 10} more transactions
              </div>
            )}
          </TransactionsList>
        </UncategorizedSection>
      )}

      {/* Categorized Transactions */}
      <Section>
        <SectionTitle>Categories Overview</SectionTitle>
        
        {categorizedData.length > 0 ? (
          <CategoriesGrid>
            {categorizedData.map(([category, transactions]) => {
              const stats = getCategoryStats(transactions);
              
              return (
                <CategoryCard key={category}>
                  <CategoryHeader>
                    <CategoryName>{category}</CategoryName>
                    <CategoryActions>
                      <ActionButton title="Edit category">
                        <FiEdit3 size={16} />
                      </ActionButton>
                    </CategoryActions>
                  </CategoryHeader>
                  
                  <CategoryStats>
                    <StatItem>
                      <StatValue>{stats.count}</StatValue>
                      <StatLabel>Transactions</StatLabel>
                    </StatItem>
                    <StatItem>
                      <StatValue>{formatCurrency(stats.total)}</StatValue>
                      <StatLabel>Total Spent</StatLabel>
                    </StatItem>
                  </CategoryStats>
                  
                  <TransactionsList>
                    {transactions
                      .filter(t => t.amount < 0)
                      .slice(0, 5)
                      .map((transaction) => (
                        <TransactionItem key={transaction.id}>
                          <div>
                            <TransactionDescription>
                              {transaction.description.length > 30 
                                ? transaction.description.substring(0, 30) + '...'
                                : transaction.description
                              }
                            </TransactionDescription>
                            <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                              {transaction.date}
                            </div>
                          </div>
                          <TransactionAmount>
                            {formatCurrency(transaction.amount)}
                          </TransactionAmount>
                        </TransactionItem>
                      ))
                    }
                  </TransactionsList>
                </CategoryCard>
              );
            })}
          </CategoriesGrid>
        ) : (
          <EmptyState>
            <div style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '0.5rem' }}>
              No categorized transactions yet
            </div>
            <div>
              Upload some statements to see your expense categories.
            </div>
          </EmptyState>
        )}
      </Section>
    </CategoriesContainer>
  );
};

export default Categories;