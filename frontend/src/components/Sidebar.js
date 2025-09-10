import React from 'react';
import { NavLink } from 'react-router-dom';
import styled from 'styled-components';
import { 
  FiHome, 
  FiCreditCard, 
  FiUpload, 
  FiBarChart2, 
  FiTag, 
  FiDollarSign 
} from 'react-icons/fi';

const SidebarContainer = styled.aside`
  width: 16rem;
  background: #1f2937;
  color: white;
  display: flex;
  flex-direction: column;
  box-shadow: 2px 0 10px rgba(0, 0, 0, 0.1);
  
  @media (max-width: 768px) {
    width: 4rem;
  }
`;

const Logo = styled.div`
  padding: 1.5rem;
  border-bottom: 1px solid #374151;
  display: flex;
  align-items: center;
  gap: 0.75rem;
`;

const LogoIcon = styled(FiDollarSign)`
  width: 2rem;
  height: 2rem;
  color: #6366f1;
`;

const LogoText = styled.span`
  font-size: 1.25rem;
  font-weight: 700;
  
  @media (max-width: 768px) {
    display: none;
  }
`;

const Navigation = styled.nav`
  flex: 1;
  padding: 1rem 0;
`;

const NavList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
`;

const NavItem = styled.li`
  margin: 0 1rem;
`;

const NavLinkStyled = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  text-decoration: none;
  color: #d1d5db;
  font-weight: 500;
  transition: all 0.2s;
  
  &:hover {
    background-color: #374151;
    color: white;
  }
  
  &.active {
    background-color: #6366f1;
    color: white;
  }
  
  @media (max-width: 768px) {
    justify-content: center;
    span {
      display: none;
    }
  }
`;

const NavIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 1.25rem;
`;

const Footer = styled.div`
  padding: 1rem;
  border-top: 1px solid #374151;
  text-align: center;
  font-size: 0.75rem;
  color: #9ca3af;
`;

const navigationItems = [
  { path: '/', icon: FiHome, label: 'Dashboard' },
  { path: '/transactions', icon: FiCreditCard, label: 'Transactions' },
  { path: '/upload', icon: FiUpload, label: 'Upload' },
  { path: '/analytics', icon: FiBarChart2, label: 'Analytics' },
  { path: '/categories', icon: FiTag, label: 'Categories' },
];

const Sidebar = () => {
  return (
    <SidebarContainer>
      <Logo>
        <LogoIcon />
        <LogoText>ExpenseTracker</LogoText>
      </Logo>
      
      <Navigation>
        <NavList>
          {navigationItems.map((item) => (
            <NavItem key={item.path}>
              <NavLinkStyled
                to={item.path}
                className={({ isActive }) => isActive ? 'active' : ''}
              >
                <NavIcon>
                  <item.icon size={20} />
                </NavIcon>
                <span>{item.label}</span>
              </NavLinkStyled>
            </NavItem>
          ))}
        </NavList>
      </Navigation>
      
      <Footer>
        © 2024 Expense Tracker
      </Footer>
    </SidebarContainer>
  );
};

export default Sidebar;