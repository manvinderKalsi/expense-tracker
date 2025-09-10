import React, { useState } from 'react';
import { useQuery, useQueryClient } from 'react-query';
import styled from 'styled-components';
import { FiTrash2, FiRefreshCw, FiCheckCircle, FiAlertCircle, FiClock } from 'react-icons/fi';
import toast from 'react-hot-toast';

import FileUpload from '../components/FileUpload';
import { uploadAPI } from '../services/api';

const UploadContainer = styled.div`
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

const StatementsTable = styled.div`
  overflow-x: auto;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
`;

const TableHeader = styled.thead`
  background-color: #f9fafb;
`;

const TableHeaderCell = styled.th`
  padding: 0.75rem 1rem;
  text-align: left;
  font-weight: 600;
  color: #374151;
  border-bottom: 1px solid #e5e7eb;
  font-size: 0.875rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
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
`;

const StatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  
  &.completed {
    background-color: #d1fae5;
    color: #065f46;
  }
  
  &.processing {
    background-color: #fef3cd;
    color: #92400e;
  }
  
  &.error {
    background-color: #fee2e2;
    color: #991b1b;
  }
  
  &.pending {
    background-color: #e0e7ff;
    color: #3730a3;
  }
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
    background-color: #f3f4f6;
    color: #374151;
  }
  
  &.danger:hover {
    background-color: #fee2e2;
    color: #dc2626;
  }
  
  &.primary:hover {
    background-color: #dbeafe;
    color: #2563eb;
  }
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 3rem 2rem;
  color: #6b7280;
`;

const EmptyStateIcon = styled.div`
  width: 4rem;
  height: 4rem;
  margin: 0 auto 1rem;
  background-color: #f3f4f6;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #9ca3af;
`;

const LoadingSpinner = styled.div`
  display: inline-block;
  width: 1rem;
  height: 1rem;
  border: 2px solid #e5e7eb;
  border-radius: 50%;
  border-top-color: #3b82f6;
  animation: spin 1s ease-in-out infinite;
  
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;

const Upload = () => {
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);

  const { data: statements, isLoading, refetch } = useQuery(
    'statements',
    uploadAPI.getStatements,
    {
      refetchInterval: (data) => {
        // Refresh every 2 seconds if there are processing statements
        const hasProcessing = data?.some(s => s.status === 'processing');
        return hasProcessing ? 2000 : false;
      }
    }
  );

  const handleUploadStart = () => {
    setIsUploading(true);
  };

  const handleUploadComplete = (statementId, status) => {
    setIsUploading(false);
    queryClient.invalidateQueries('statements');
    queryClient.invalidateQueries('transactions');
    queryClient.invalidateQueries('monthlyTrends');
    queryClient.invalidateQueries('categoryBreakdown');
    queryClient.invalidateQueries('insights');
  };

  const handleDeleteStatement = async (statementId, filename) => {
    if (!window.confirm(`Are you sure you want to delete "${filename}"? This will also delete all associated transactions.`)) {
      return;
    }

    try {
      await uploadAPI.deleteStatement(statementId);
      toast.success('Statement deleted successfully');
      queryClient.invalidateQueries('statements');
      queryClient.invalidateQueries('transactions');
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete statement');
    }
  };

  const handleReprocessStatement = async (statementId) => {
    try {
      await uploadAPI.reprocessStatement(statementId);
      toast.success('Reprocessing started');
      queryClient.invalidateQueries('statements');
    } catch (error) {
      console.error('Reprocess error:', error);
      toast.error('Failed to start reprocessing');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <FiCheckCircle size={14} />;
      case 'error':
        return <FiAlertCircle size={14} />;
      case 'processing':
        return <LoadingSpinner />;
      default:
        return <FiClock size={14} />;
    }
  };

  return (
    <UploadContainer>
      <PageTitle>Upload Statements</PageTitle>
      
      <Section>
        <SectionTitle>Upload PDF Statement</SectionTitle>
        <FileUpload 
          onUploadStart={handleUploadStart}
          onUploadComplete={handleUploadComplete}
        />
      </Section>

      <Section>
        <SectionTitle>Uploaded Statements</SectionTitle>
        
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <LoadingSpinner style={{ width: '2rem', height: '2rem' }} />
            <div style={{ marginTop: '1rem', color: '#6b7280' }}>
              Loading statements...
            </div>
          </div>
        ) : statements && statements.length > 0 ? (
          <StatementsTable>
            <Table>
              <TableHeader>
                <tr>
                  <TableHeaderCell>Filename</TableHeaderCell>
                  <TableHeaderCell>Upload Date</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Transactions</TableHeaderCell>
                  <TableHeaderCell>Actions</TableHeaderCell>
                </tr>
              </TableHeader>
              <tbody>
                {statements.map((statement) => (
                  <TableRow key={statement.id}>
                    <TableCell>
                      <div style={{ fontWeight: '600' }}>
                        {statement.filename}
                      </div>
                      {statement.error_message && (
                        <div style={{ fontSize: '0.75rem', color: '#dc2626', marginTop: '0.25rem' }}>
                          {statement.error_message}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {formatDate(statement.upload_date)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge className={statement.status}>
                        {getStatusIcon(statement.status)}
                        {statement.status}
                      </StatusBadge>
                    </TableCell>
                    <TableCell>
                      {statement.transaction_count || 0}
                    </TableCell>
                    <TableCell>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {statement.status === 'error' && (
                          <ActionButton
                            className="primary"
                            onClick={() => handleReprocessStatement(statement.id)}
                            title="Reprocess"
                          >
                            <FiRefreshCw size={16} />
                          </ActionButton>
                        )}
                        <ActionButton
                          className="danger"
                          onClick={() => handleDeleteStatement(statement.id, statement.filename)}
                          title="Delete"
                        >
                          <FiTrash2 size={16} />
                        </ActionButton>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </tbody>
            </Table>
          </StatementsTable>
        ) : (
          <EmptyState>
            <EmptyStateIcon>
              <FiClock size={24} />
            </EmptyStateIcon>
            <div style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '0.5rem' }}>
              No statements uploaded yet
            </div>
            <div>
              Upload your first PDF statement to get started with expense tracking.
            </div>
          </EmptyState>
        )}
      </Section>
    </UploadContainer>
  );
};

export default Upload;