import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const BarChart = ({ 
  data, 
  title, 
  height = 400,
  showLegend = true,
  horizontal = false,
  stacked = false,
  colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444']
}) => {
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: horizontal ? 'y' : 'x',
    plugins: {
      legend: {
        display: showLegend,
        position: 'top',
      },
      title: {
        display: !!title,
        text: title,
        font: {
          size: 16,
          weight: 'bold'
        },
        padding: {
          bottom: 20
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: 'white',
        bodyColor: 'white',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: true,
        callbacks: {
          label: function(context) {
            let label = context.dataset.label || '';
            if (label) {
              label += ': ';
            }
            if (context.parsed.y !== null) {
              const value = horizontal ? context.parsed.x : context.parsed.y;
              label += new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD'
              }).format(value);
            }
            return label;
          }
        }
      }
    },
    scales: {
      x: {
        display: true,
        stacked: stacked,
        grid: {
          display: !horizontal,
          color: '#f3f4f6'
        },
        ticks: {
          color: '#6b7280',
          callback: function(value) {
            if (horizontal) {
              return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
              }).format(value);
            }
            return this.getLabelForValue(value);
          }
        }
      },
      y: {
        display: true,
        stacked: stacked,
        grid: {
          display: horizontal,
          color: '#f3f4f6'
        },
        ticks: {
          color: '#6b7280',
          callback: function(value) {
            if (!horizontal) {
              return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
              }).format(value);
            }
            return this.getLabelForValue(value);
          }
        }
      }
    },
    elements: {
      bar: {
        borderRadius: 4,
        borderSkipped: false,
      }
    }
  };

  const chartData = {
    labels: data.labels,
    datasets: data.datasets.map((dataset, index) => ({
      ...dataset,
      backgroundColor: dataset.backgroundColor || colors[index % colors.length] + '80',
      borderColor: dataset.borderColor || colors[index % colors.length],
      borderWidth: 1,
      hoverBackgroundColor: dataset.backgroundColor || colors[index % colors.length],
      hoverBorderColor: dataset.borderColor || colors[index % colors.length],
      hoverBorderWidth: 2
    }))
  };

  return (
    <div style={{ height: `${height}px`, width: '100%' }}>
      <Bar data={chartData} options={options} />
    </div>
  );
};

export default BarChart;