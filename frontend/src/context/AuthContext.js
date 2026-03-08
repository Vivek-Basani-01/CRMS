import React, { createContext, useContext, useState, useEffect } from "react";
import { getUser, setUser as saveUser, getAuthToken, setAuthToken, logout as doLogout } from "../lib/utils";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = getUser();
    const token = getAuthToken();
    
    if (storedUser && token) {
      setUserState(storedUser);
    }
    setLoading(false);
  }, []);

  const login = (userData, token) => {
    setUserState(userData);
    saveUser(userData);
    setAuthToken(token);
  };

  const logout = () => {
    setUserState(null);
    doLogout();
  };

  const updateUser = (userData) => {
    setUserState(userData);
    saveUser(userData);
  };

  const isAdmin = user?.role === "admin";
  const isSalesRep = user?.role === "sales_rep";
  const isOperations = user?.role === "operations";

  return (
    <AuthContext.Provider value={{ 
      user, 
      login, 
      logout, 
      updateUser,
      loading, 
      isAuthenticated: !!user,
      isAdmin,
      isSalesRep,
      isOperations
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
