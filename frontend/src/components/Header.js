import React from 'react';
import styled from 'styled-components';
import { FiBell, FiSearch, FiUser } from 'react-icons/fi';

const HeaderContainer = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background: white;
  border-bottom: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
  
  @media (max-width: 768px) {
    padding: 1rem;
  }
`;

const SearchContainer = styled.div`
  position: relative;
  flex: 1;
  max-width: 500px;
  margin: 0 2rem;
  
  @media (max-width: 768px) {
    display: none;
  }
`;

const SearchInput = styled.input`
  width: 100%;
  padding: 0.75rem 1rem 0.75rem 3rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  
  &:focus {
    outline: none;
    border-color: #6366f1;
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
  }
`;

const SearchIcon = styled(FiSearch)`
  position: absolute;
  left: 1rem;
  top: 50%;
  transform: translateY(-50%);
  color: #9ca3af;
  width: 1rem;
  height: 1rem;
`;

const RightSection = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
`;

const IconButton = styled.button`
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
`;

const ProfileSection = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: background-color 0.2s;
  
  &:hover {
    background-color: #f3f4f6;
  }
`;

const ProfileInfo = styled.div`
  text-align: right;
  
  @media (max-width: 768px) {
    display: none;
  }
`;

const ProfileName = styled.div`
  font-size: 0.875rem;
  font-weight: 600;
  color: #1f2937;
`;

const ProfileRole = styled.div`
  font-size: 0.75rem;
  color: #6b7280;
`;

const ProfileAvatar = styled.div`
  width: 2rem;
  height: 2rem;
  background-color: #6366f1;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 600;
  font-size: 0.875rem;
`;

const Title = styled.h1`
  font-size: 1.5rem;
  font-weight: 700;
  color: #1f2937;
  margin: 0;
  
  @media (max-width: 768px) {
    font-size: 1.25rem;
  }
`;

const Header = ({ onSearch }) => {
  const handleSearchChange = (e) => {
    if (onSearch) {
      onSearch(e.target.value);
    }
  };

  return (
    <HeaderContainer>
      <Title>Expense Tracker</Title>
      
      <SearchContainer>
        <SearchIcon />
        <SearchInput
          type="text"
          placeholder="Search transactions..."
          onChange={handleSearchChange}
        />
      </SearchContainer>
      
      <RightSection>
        <IconButton>
          <FiBell size={20} />
        </IconButton>
        
        <ProfileSection>
          <ProfileInfo>
            <ProfileName>John Doe</ProfileName>
            <ProfileRole>Personal</ProfileRole>
          </ProfileInfo>
          <ProfileAvatar>
            JD
          </ProfileAvatar>
        </ProfileSection>
      </RightSection>
    </HeaderContainer>
  );
};

export default Header;