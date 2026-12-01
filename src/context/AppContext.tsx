import React, { createContext, ReactNode, useState } from 'react';
import type { AppContextType, User } from '../types';

const AppContext = createContext<AppContextType | undefined>(undefined);

interface AppProviderProps {
  children: ReactNode;
}

// Read the demo session synchronously so route visibility is stable on the
// first render. This browser-local state is not authentication or authorization.
const readStoredUser = (): User | null => {
  try {
    const stored = localStorage.getItem('user');
    return stored ? (JSON.parse(stored) as User) : null;
  } catch {
    return null;
  }
};

const readStoredAuth = (): boolean => {
  return localStorage.getItem('isAuthenticated') === 'true';
};

// Non-secure demo credentials for UI walkthroughs only; never use for access control.
const demoUsers: Record<string, { password: string; user: User }> = {
  'admin@example.com': {
    password: '123456',
    user: {
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'admin',
    },
  },
  'teacher@example.com': {
    password: '123456',
    user: {
      name: 'Teacher User',
      email: 'teacher@example.com',
      role: 'teacher',
    },
  },
  'student@example.com': {
    password: '123456',
    user: {
      name: 'Student User',
      email: 'student@example.com',
      role: 'student',
    },
  },
};

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(readStoredUser);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => readStoredAuth() && !!readStoredUser());
  const [isLoading, setIsLoading] = useState(false);

  const login = async (email: string, password: string): Promise<void> => {
    setIsLoading(true);
    
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const demoUser = demoUsers[email];
      if (!demoUser || demoUser.password !== password) {
        throw new Error('Invalid credentials');
      }
      
      setUser(demoUser.user);
      setIsAuthenticated(true);
      
      // Store in localStorage for persistence
      localStorage.setItem('user', JSON.stringify(demoUser.user));
      localStorage.setItem('isAuthenticated', 'true');
    } finally {
      setIsLoading(false);
    }
  };

  const logout = (): void => {
    setUser(null);
    setIsAuthenticated(false);
    
    // Clear localStorage
    localStorage.removeItem('user');
    localStorage.removeItem('isAuthenticated');
  };

  const updateUser = (userData: Partial<User>): void => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  const appContext: AppContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
    updateUser,
  };

  return <AppContext.Provider value={appContext}>{children}</AppContext.Provider>;
};

export { AppContext };
