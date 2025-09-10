import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import styled, { keyframes } from 'styled-components';
import { FiUploadCloud, FiFile, FiX, FiCheck, FiAlertCircle } from 'react-icons/fi';
import { uploadAPI } from '../services/api';
import toast from 'react-hot-toast';

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
`;

const DropzoneContainer = styled.div`
  border: 2px dashed ${props => 
    props.isDragActive ? '#6366f1' : 
    props.isError ? '#ef4444' : '#d1d5db'
  };
  border-radius: 0.75rem;
  padding: 3rem 2rem;
  text-align: center;
  background-color: ${props => 
    props.isDragActive ? '#eef2ff' : 
    props.isError ? '#fef2f2' : '#fafafa'
  };
  transition: all 0.3s ease;
  cursor: pointer;
  
  &:hover {
    border-color: #6366f1;
    background-color: #eef2ff;
  }
`;

const UploadIcon = styled(FiUploadCloud)`
  width: 3rem;
  height: 3rem;
  color: ${props => props.isError ? '#ef4444' : '#6366f1'};
  margin-bottom: 1rem;
  animation: ${props => props.isUploading ? pulse : 'none'} 2s infinite;
`;

const UploadText = styled.div`
  font-size: 1.125rem;
  font-weight: 600;
  color: #374151;
  margin-bottom: 0.5rem;
`;

const UploadSubtext = styled.div`
  font-size: 0.875rem;
  color: #6b7280;
`;

const FileList = styled.div`
  margin-top: 2rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const FileItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: between;
  padding: 1rem;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
`;

const FileInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
`;

const FileIcon = styled(FiFile)`
  width: 1.5rem;
  height: 1.5rem;
  color: #6b7280;
`;

const FileDetails = styled.div`
  flex: 1;
`;

const FileName = styled.div`
  font-weight: 600;
  color: #374151;
  font-size: 0.875rem;
`;

const FileSize = styled.div`
  font-size: 0.75rem;
  color: #6b7280;
`;

const FileStatus = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  
  &.uploading { color: #3b82f6; }
  &.success { color: #10b981; }
  &.error { color: #ef4444; }
  &.processing { color: #f59e0b; }
`;

const ProgressBar = styled.div`
  width: 100%;
  height: 0.25rem;
  background-color: #e5e7eb;
  border-radius: 0.125rem;
  overflow: hidden;
  margin-top: 0.5rem;
`;

const ProgressFill = styled.div`
  height: 100%;
  background-color: #6366f1;
  width: ${props => props.progress}%;
  transition: width 0.3s ease;
`;

const RemoveButton = styled.button`
  padding: 0.25rem;
  border: none;
  background: none;
  color: #6b7280;
  cursor: pointer;
  border-radius: 0.25rem;
  transition: color 0.2s;
  
  &:hover {
    color: #ef4444;
  }
`;

const StatusIcon = ({ status }) => {
  switch (status) {
    case 'success':
      return <FiCheck color="#10b981" />;
    case 'error':
      return <FiAlertCircle color="#ef4444" />;
    default:
      return null;
  }
};

const FileUpload = ({ onUploadComplete, onUploadStart }) => {
  const [files, setFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const onDrop = useCallback(async (acceptedFiles, rejectedFiles) => {
    // Handle rejected files
    if (rejectedFiles.length > 0) {
      rejectedFiles.forEach(rejection => {
        toast.error(`${rejection.file.name}: ${rejection.errors[0].message}`);
      });
      return;
    }

    // Add files to state
    const newFiles = acceptedFiles.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      size: file.size,
      status: 'pending',
      progress: 0,
      statementId: null
    }));

    setFiles(prevFiles => [...prevFiles, ...newFiles]);
    setIsUploading(true);

    if (onUploadStart) {
      onUploadStart();
    }

    // Upload files
    for (const fileItem of newFiles) {
      await uploadFile(fileItem);
    }

    setIsUploading(false);
  }, [onUploadStart, onUploadComplete]);

  const uploadFile = async (fileItem) => {
    try {
      // Update status to uploading
      updateFileStatus(fileItem.id, 'uploading', 0);

      const response = await uploadAPI.uploadStatement(
        fileItem.file,
        (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          updateFileStatus(fileItem.id, 'uploading', progress);
        }
      );

      // Update status to processing
      updateFileStatus(fileItem.id, 'processing', 100, response.statementId);

      // Poll for processing status
      pollProcessingStatus(fileItem.id, response.statementId);

    } catch (error) {
      console.error('Upload error:', error);
      updateFileStatus(fileItem.id, 'error', 0);
      toast.error(`Failed to upload ${fileItem.name}: ${error.message}`);
    }
  };

  const pollProcessingStatus = async (fileId, statementId) => {
    const maxAttempts = 30; // 30 seconds timeout
    let attempts = 0;

    const checkStatus = async () => {
      try {
        const status = await uploadAPI.getStatus(statementId);
        
        if (status.status === 'completed') {
          updateFileStatus(fileId, 'success', 100, statementId);
          toast.success(`Successfully processed ${status.transaction_count} transactions`);
          
          if (onUploadComplete) {
            onUploadComplete(statementId, status);
          }
          return;
        }
        
        if (status.status === 'error') {
          updateFileStatus(fileId, 'error', 100, statementId);
          toast.error(`Processing failed: ${status.error_message}`);
          return;
        }
        
        // Still processing, check again
        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(checkStatus, 1000);
        } else {
          updateFileStatus(fileId, 'error', 100, statementId);
          toast.error('Processing timeout');
        }
      } catch (error) {
        console.error('Status check error:', error);
        updateFileStatus(fileId, 'error', 100, statementId);
        toast.error('Failed to check processing status');
      }
    };

    checkStatus();
  };

  const updateFileStatus = (fileId, status, progress, statementId = null) => {
    setFiles(prevFiles => 
      prevFiles.map(file => 
        file.id === fileId 
          ? { ...file, status, progress, statementId }
          : file
      )
    );
  };

  const removeFile = (fileId) => {
    setFiles(prevFiles => prevFiles.filter(file => file.id !== fileId));
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    multiple: true,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  return (
    <div>
      <DropzoneContainer
        {...getRootProps()}
        isDragActive={isDragActive}
        isError={false}
      >
        <input {...getInputProps()} />
        <UploadIcon isUploading={isUploading} />
        <UploadText>
          {isDragActive ? 'Drop files here' : 'Upload PDF Statements'}
        </UploadText>
        <UploadSubtext>
          Drag & drop PDF files here, or click to select files
          <br />
          Maximum file size: 10MB
        </UploadSubtext>
      </DropzoneContainer>

      {files.length > 0 && (
        <FileList>
          {files.map((file) => (
            <FileItem key={file.id}>
              <FileInfo>
                <FileIcon />
                <FileDetails>
                  <FileName>{file.name}</FileName>
                  <FileSize>{formatFileSize(file.size)}</FileSize>
                  {file.status === 'uploading' && (
                    <ProgressBar>
                      <ProgressFill progress={file.progress} />
                    </ProgressBar>
                  )}
                </FileDetails>
              </FileInfo>
              
              <FileStatus className={file.status}>
                <StatusIcon status={file.status} />
                {file.status === 'pending' && 'Pending'}
                {file.status === 'uploading' && `Uploading ${file.progress}%`}
                {file.status === 'processing' && 'Processing...'}
                {file.status === 'success' && 'Completed'}
                {file.status === 'error' && 'Failed'}
              </FileStatus>

              {(file.status === 'error' || file.status === 'success') && (
                <RemoveButton onClick={() => removeFile(file.id)}>
                  <FiX size={18} />
                </RemoveButton>
              )}
            </FileItem>
          ))}
        </FileList>
      )}
    </div>
  );
};

export default FileUpload;