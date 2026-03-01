import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  login: (username: string, password?: string) => boolean;
  register: (username: string, name: string, password?: string, role?: UserRole) => boolean;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('school_kitchen_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setIsLoading(false);
  }, []);

  const login = (username: string, password?: string) => {
    let foundUser: User | null = null;

    // Hardcoded admin check
    if (username === 'admin' && password === 'admin') {
       foundUser = { username: 'admin', role: 'admin', name: 'Administrator' };
    } else {
       // Check registered users
       const registeredUsersStr = localStorage.getItem('registered_users');
       const registeredUsers: User[] = registeredUsersStr ? JSON.parse(registeredUsersStr) : [];
       
       const userMatch = registeredUsers.find(u => u.username === username);
       
       if (userMatch) {
         // If user has a password set, verify it
         if (userMatch.password && userMatch.password === password) {
           foundUser = userMatch;
         } 
         // If user has no password (legacy), allow login (or you could block it)
         else if (!userMatch.password) {
           foundUser = userMatch;
         }
       }
    }

    if (foundUser) {
      // Don't store password in session if possible, but for simplicity we just store the user object
      // We can strip the password before setting state if we want, but let's keep it simple
      setUser(foundUser);
      localStorage.setItem('school_kitchen_user', JSON.stringify(foundUser));
      return true;
    }
    return false;
  };

  const register = (username: string, name: string, password?: string, role: UserRole = 'student') => {
    const newUser: User = { username, name, role, password };
    
    const registeredUsersStr = localStorage.getItem('registered_users');
    const registeredUsers: User[] = registeredUsersStr ? JSON.parse(registeredUsersStr) : [];
    
    // Check if already exists
    if (registeredUsers.some(u => u.username === username)) {
      return false;
    }

    const updatedUsers = [...registeredUsers, newUser];
    localStorage.setItem('registered_users', JSON.stringify(updatedUsers));
    
    // Auto login
    setUser(newUser);
    localStorage.setItem('school_kitchen_user', JSON.stringify(newUser));
    return true;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('school_kitchen_user');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, register, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
