import React, { useState } from 'react';
import { useQuery } from 'react-query';
import styled from 'styled-components';
import { FiCalendar } from 'react-icons/fi';

import LineChart from '../components/charts/LineChart';
import BarChart from '../components/charts/BarChart';
import PieChart from '../components/charts/PieChart';
import { analyticsAPI } from '../services/api';

const AnalyticsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2rem;
`;

const PageHeader = styled.div`
  display: flex;
  justify-content: space-between;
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

const Controls = styled.div`
  display: flex;
  gap: 1rem;
  align-items: center;
`;

const YearSelect = styled.select`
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

const ChartGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: 2rem;
`;

const ChartCard = styled.div`
  background: white;
  padding: 2rem;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border: 1px solid #e5e7eb;
`;

const ChartTitle = styled.h2`
  font-size: 1.5rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 1.5rem 0;
`;

const TwoColumnGrid = styled.div`
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 2rem;
  
  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
  }
`;

const LoadingCard = styled.div`
  background: white;
  padding: 3rem 2rem;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border: 1px solid #e5e7eb;
  text-align: center;
  color: #6b7280;
`;

const StatsCard = styled.div`
  background: white;
  padding: 1.5rem;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border: 1px solid #e5e7eb;
  margin-bottom: 2rem;
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 2rem;
`;

const StatItem = styled.div`
  text-align: center;
`;

const StatValue = styled.div`
  font-size: 2rem;
  font-weight: 700;
  color: #1f2937;
  margin-bottom: 0.5rem;
`;

const StatLabel = styled.div`
  font-size: 0.875rem;
  color: #6b7280;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
`;

const Analytics = () => {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const currentDate = new Date();
  const currentMonth = currentDate.toISOString().slice(0, 7);
  const startOfMonth = `${currentMonth}-01`;
  const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0)
    .toISOString().slice(0, 10);

  // Fetch analytics data
  const { data: monthlyTrends, isLoading: trendsLoading } = useQuery(
    ['monthlyTrends', selectedYear],
    () => analyticsAPI.getMonthlyTrends(selectedYear)
  );

  const { data: categoryData, isLoading: categoryLoading } = useQuery(
    ['categoryBreakdown', startOfMonth, endOfMonth],
    () => analyticsAPI.getCategoryBreakdown(startOfMonth, endOfMonth)
  );

  const { data: topMerchants, isLoading: merchantsLoading } = useQuery(
    ['topMerchants', startOfMonth, endOfMonth],
    () => analyticsAPI.getTopMerchants(startOfMonth, endOfMonth, 10)
  );

  const { data: yearOverYear } = useQuery(
    'yearOverYear',
    () => analyticsAPI.getYearOverYearComparison()
  );

  const { data: dailyPatterns } = useQuery(
    'dailyPatterns',
    () => analyticsAPI.getDailyPatterns(30)
  );

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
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
      },
      {
        label: 'Net',
        data: monthlyTrends.data.map(d => d.net),
        borderColor: '#6366f1',
        backgroundColor: '#6366f120'
      }
    ]
  } : null;

  const categoryChartData = categoryData ? {
    labels: categoryData.categories.slice(0, 8).map(c => c.category),
    values: categoryData.categories.slice(0, 8).map(c => c.total)
  } : null;

  const merchantChartData = topMerchants ? {
    labels: topMerchants.merchants.map(m => m.merchant),
    datasets: [{
      label: 'Amount Spent',
      data: topMerchants.merchants.map(m => m.total)
    }]
  } : null;

  const dailyChartData = dailyPatterns ? {
    labels: dailyPatterns.dailySpending.map(d => d.formatted),
    datasets: [{
      label: 'Daily Expenses',
      data: dailyPatterns.dailySpending.map(d => d.expenses),
      borderColor: '#6366f1',
      backgroundColor: '#6366f120'
    }]
  } : null;

  const availableYears = [];
  const currentYear = new Date().getFullYear();
  for (let year = currentYear; year >= currentYear - 5; year--) {
    availableYears.push(year);
  }

  return (
    <AnalyticsContainer>
      <PageHeader>
        <PageTitle>Analytics</PageTitle>
        <Controls>
          <YearSelect
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
          >
            {availableYears.map(year => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </YearSelect>
        </Controls>
      </PageHeader>

      {/* Summary Stats */}
      {monthlyTrends && (
        <StatsCard>
          <ChartTitle>{selectedYear} Summary</ChartTitle>
          <StatsGrid>
            <StatItem>
              <StatValue>{formatCurrency(monthlyTrends.summary.totalExpenses)}</StatValue>
              <StatLabel>Total Expenses</StatLabel>
            </StatItem>
            <StatItem>
              <StatValue>{formatCurrency(monthlyTrends.summary.totalIncome)}</StatValue>
              <StatLabel>Total Income</StatLabel>
            </StatItem>
            <StatItem>
              <StatValue>{formatCurrency(monthlyTrends.summary.avgMonthlyExpenses)}</StatValue>
              <StatLabel>Avg Monthly Expenses</StatLabel>
            </StatItem>
            <StatItem>
              <StatValue>{categoryData ? categoryData.categoryCount : 0}</StatValue>
              <StatLabel>Active Categories</StatLabel>
            </StatItem>
          </StatsGrid>
        </StatsCard>
      )}

      {/* Monthly Trends */}
      <ChartCard>
        <ChartTitle>Monthly Spending Trends - {selectedYear}</ChartTitle>
        {trendsLoading ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
            Loading trends...
          </div>
        ) : trendChartData ? (
          <LineChart 
            data={trendChartData}
            height={400}
            filled={true}
          />
        ) : (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
            No trend data available for {selectedYear}
          </div>
        )}
      </ChartCard>

      {/* Category and Merchants */}
      <TwoColumnGrid>
        <ChartCard>
          <ChartTitle>Top Categories This Month</ChartTitle>
          {categoryLoading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
              Loading categories...
            </div>
          ) : categoryChartData ? (
            <PieChart 
              data={categoryChartData}
              height={400}
            />
          ) : (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
              No category data available
            </div>
          )}
        </ChartCard>

        <ChartCard>
          <ChartTitle>Top Merchants</ChartTitle>
          {merchantsLoading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
              Loading merchants...
            </div>
          ) : merchantChartData ? (
            <BarChart 
              data={merchantChartData}
              height={400}
              horizontal={true}
              showLegend={false}
            />
          ) : (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
              No merchant data available
            </div>
          )}
        </ChartCard>
      </TwoColumnGrid>

      {/* Daily Spending Pattern */}
      {dailyChartData && (
        <ChartCard>
          <ChartTitle>Daily Spending Pattern (Last 30 Days)</ChartTitle>
          <LineChart 
            data={dailyChartData}
            height={350}
            filled={true}
            showLegend={false}
          />
        </ChartCard>
      )}
    </AnalyticsContainer>
  );
};

export default Analytics;