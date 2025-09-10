import React, { useState, useEffect } from 'react';
import { useQuery } from 'react-query';
import styled from 'styled-components';
import { 
  FiTrendingUp, 
  FiTrendingDown, 
  FiDollarSign, 
  FiCreditCard,
  FiCalendar,
  FiArrowUp,
  FiArrowDown
} from 'react-icons/fi';

import LineChart from '../components/charts/LineChart';
import PieChart from '../components/charts/PieChart';
import BarChart from '../components/charts/BarChart';
import { analyticsAPI, transactionAPI } from '../services/api';

const DashboardContainer = styled.div`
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

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
`;

const StatCard = styled.div`
  background: white;
  padding: 1.5rem;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border: 1px solid #e5e7eb;
`;

const StatHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
`;

const StatTitle = styled.h3`
  font-size: 0.875rem;
  font-weight: 600;
  color: #6b7280;
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
`;

const StatIcon = styled.div`
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: ${props => props.color}20;
  color: ${props => props.color};
`;

const StatValue = styled.div`
  font-size: 2rem;
  font-weight: 700;
  color: #1f2937;
  margin-bottom: 0.5rem;
`;

const StatChange = styled.div`
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.875rem;
  color: ${props => props.trend === 'up' ? '#10b981' : props.trend === 'down' ? '#ef4444' : '#6b7280'};
`;

const ChartsGrid = styled.div`
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 2rem;
  margin-bottom: 2rem;
  
  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
  }
`;

const ChartCard = styled.div`
  background: white;
  padding: 1.5rem;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border: 1px solid #e5e7eb;
`;

const ChartTitle = styled.h2`
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 1rem 0;
`;

const InsightsSection = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
  
  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

const InsightCard = styled.div`
  background: white;
  padding: 1.5rem;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border: 1px solid #e5e7eb;
`;

const InsightList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const InsightItem = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  border-radius: 0.5rem;
  background-color: ${props => {
    switch (props.type) {
      case 'warning': return '#fef3cd';
      case 'positive': return '#d1fae5';
      case 'info': return '#dbeafe';
      default: return '#f9fafb';
    }
  }};
  border: 1px solid ${props => {
    switch (props.type) {
      case 'warning': return '#f59e0b';
      case 'positive': return '#10b981';
      case 'info': return '#3b82f6';
      default: return '#e5e7eb';
    }
  }};
`;

const InsightContent = styled.div`
  flex: 1;
`;

const InsightTitle = styled.div`
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 0.25rem;
`;

const InsightMessage = styled.div`
  font-size: 0.875rem;
  color: #6b7280;
`;

const LoadingCard = styled.div`
  background: white;
  padding: 2rem;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border: 1px solid #e5e7eb;
  text-align: center;
  color: #6b7280;
`;

const Dashboard = () => {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().toISOString().slice(0, 7);
  
  // Fetch data
  const { data: monthlyTrends, isLoading: trendsLoading } = useQuery(
    ['monthlyTrends', currentYear],
    () => analyticsAPI.getMonthlyTrends(currentYear),
    { staleTime: 5 * 60 * 1000 }
  );

  const { data: categoryData, isLoading: categoryLoading } = useQuery(
    'categoryBreakdown',
    () => analyticsAPI.getCategoryBreakdown(),
    { staleTime: 5 * 60 * 1000 }
  );

  const { data: insights, isLoading: insightsLoading } = useQuery(
    'insights',
    () => analyticsAPI.getInsights(),
    { staleTime: 5 * 60 * 1000 }
  );

  const { data: recentTransactions } = useQuery(
    'recentTransactions',
    () => transactionAPI.getAll({ limit: 5 }),
    { staleTime: 2 * 60 * 1000 }
  );

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatChange = (change) => {
    const absChange = Math.abs(change);
    return `${change >= 0 ? '+' : ''}${absChange.toFixed(1)}%`;
  };

  // Prepare chart data
  const trendChartData = monthlyTrends ? {
    labels: monthlyTrends.data.map(d => d.monthName),
    datasets: [
      {
        label: 'Expenses',
        data: monthlyTrends.data.map(d => d.expenses),
        borderColor: '#ef4444',
        backgroundColor: '#ef444420'
      },
      {
        label: 'Income',
        data: monthlyTrends.data.map(d => d.income),
        borderColor: '#10b981',
        backgroundColor: '#10b98120'
      }
    ]
  } : null;

  const categoryChartData = categoryData ? {
    labels: categoryData.categories.map(c => c.category),
    values: categoryData.categories.map(c => c.total)
  } : null;

  if (trendsLoading || categoryLoading || insightsLoading) {
    return (
      <DashboardContainer>
        <PageTitle>Dashboard</PageTitle>
        <LoadingCard>Loading dashboard data...</LoadingCard>
      </DashboardContainer>
    );
  }

  return (
    <DashboardContainer>
      <PageTitle>Dashboard</PageTitle>
      
      {/* Stats Cards */}
      <StatsGrid>
        <StatCard>
          <StatHeader>
            <StatTitle>Monthly Expenses</StatTitle>
            <StatIcon color="#ef4444">
              <FiTrendingDown size={20} />
            </StatIcon>
          </StatHeader>
          <StatValue>
            {formatCurrency(insights?.currentMonthExpenses || 0)}
          </StatValue>
          <StatChange trend={insights?.monthlyChange > 0 ? 'up' : 'down'}>
            {insights?.monthlyChange > 0 ? <FiArrowUp /> : <FiArrowDown />}
            {formatChange(insights?.monthlyChange || 0)} from last month
          </StatChange>
        </StatCard>

        <StatCard>
          <StatHeader>
            <StatTitle>Total Categories</StatTitle>
            <StatIcon color="#6366f1">
              <FiDollarSign size={20} />
            </StatIcon>
          </StatHeader>
          <StatValue>{categoryData?.categoryCount || 0}</StatValue>
          <StatChange>
            Active spending categories
          </StatChange>
        </StatCard>

        <StatCard>
          <StatHeader>
            <StatTitle>Transactions</StatTitle>
            <StatIcon color="#10b981">
              <FiCreditCard size={20} />
            </StatIcon>
          </StatHeader>
          <StatValue>{recentTransactions?.count || 0}</StatValue>
          <StatChange>
            This month
          </StatChange>
        </StatCard>

        <StatCard>
          <StatHeader>
            <StatTitle>Top Category</StatTitle>
            <StatIcon color="#f59e0b">
              <FiTrendingUp size={20} />
            </StatIcon>
          </StatHeader>
          <StatValue>
            {insights?.topCategories?.[0]?.category || 'N/A'}
          </StatValue>
          <StatChange>
            {formatCurrency(insights?.topCategories?.[0]?.total_amount || 0)}
          </StatChange>
        </StatCard>
      </StatsGrid>

      {/* Charts Section */}
      <ChartsGrid>
        <ChartCard>
          <ChartTitle>Monthly Spending Trends</ChartTitle>
          {trendChartData ? (
            <LineChart 
              data={trendChartData}
              height={350}
              filled={true}
            />
          ) : (
            <LoadingCard>No trend data available</LoadingCard>
          )}
        </ChartCard>

        <ChartCard>
          <ChartTitle>Expense Categories</ChartTitle>
          {categoryChartData ? (
            <PieChart 
              data={categoryChartData}
              height={350}
            />
          ) : (
            <LoadingCard>No category data available</LoadingCard>
          )}
        </ChartCard>
      </ChartsGrid>

      {/* Insights Section */}
      <InsightsSection>
        <InsightCard>
          <ChartTitle>Insights</ChartTitle>
          {insights?.insights ? (
            <InsightList>
              {insights.insights.map((insight, index) => (
                <InsightItem key={index} type={insight.type}>
                  <InsightContent>
                    <InsightTitle>{insight.title}</InsightTitle>
                    <InsightMessage>{insight.message}</InsightMessage>
                  </InsightContent>
                </InsightItem>
              ))}
            </InsightList>
          ) : (
            <div>No insights available</div>
          )}
        </InsightCard>

        <InsightCard>
          <ChartTitle>Recent Transactions</ChartTitle>
          {recentTransactions?.transactions ? (
            <InsightList>
              {recentTransactions.transactions.slice(0, 5).map((transaction) => (
                <InsightItem key={transaction.id} type="info">
                  <InsightContent>
                    <InsightTitle>{transaction.description}</InsightTitle>
                    <InsightMessage>
                      {transaction.category} • {formatCurrency(transaction.amount)}
                    </InsightMessage>
                  </InsightContent>
                </InsightItem>
              ))}
            </InsightList>
          ) : (
            <div>No recent transactions</div>
          )}
        </InsightCard>
      </InsightsSection>
    </DashboardContainer>
  );
};

export default Dashboard;