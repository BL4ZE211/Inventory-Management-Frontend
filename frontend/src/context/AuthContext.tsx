import React, { createContext, useContext, useEffect, useState } from 'react';
import { testAuth, fetchUsers } from '../api';

export type UserRole = 'admin' | 'manager' | 'staff';

interface AuthContextValue {
  role: UserRole | null;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  loading: boolean;
  isAdmin: boolean;
  isManagerOrAdmin: boolean;
  setProfileInfo: (info: { name?: string | null; email?: string | null }) => void;
  clearProfileInfo: () => void;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  role: null,
  userId: null,
  userName: null,
  userEmail: null,
  loading: true,
  isAdmin: false,
  isManagerOrAdmin: false,
  setProfileInfo: () => {},
  clearProfileInfo: () => {},
  refreshAuth: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<UserRole | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(() =>
    localStorage.getItem('userName')
  );
  const [userEmail, setUserEmail] = useState<string | null>(() =>
    localStorage.getItem('userEmail')
  );
  const [loading, setLoading] = useState(true);

  const setProfileInfo = (info: { name?: string | null; email?: string | null }) => {
    if (info.name !== undefined) {
      if (info.name) {
        localStorage.setItem('userName', info.name);
        setUserName(info.name);
      } else {
        localStorage.removeItem('userName');
        setUserName(null);
      }
    }
    if (info.email !== undefined) {
      if (info.email) {
        localStorage.setItem('userEmail', info.email);
        setUserEmail(info.email);
      } else {
        localStorage.removeItem('userEmail');
        setUserEmail(null);
      }
    }
  };

  const clearProfileInfo = () => {
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    setUserName(null);
    setUserEmail(null);
  };

  const refreshAuth = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setRole(null);
      setUserId(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const data = await testAuth();
      const details = data?.['user details'];
      const normalizedRole =
        typeof details?.role === 'string'
          ? (details.role.toLowerCase() as UserRole)
          : null;
      const id = details?.id ?? null;
      setRole(normalizedRole);
      setUserId(id);

      if (details?.name || details?.email) {
        setProfileInfo({ name: details.name, email: details.email });
      } else if (normalizedRole === 'admin' && id && !localStorage.getItem('userName')) {
        try {
          const users = await fetchUsers(0, 50);
          if (Array.isArray(users)) {
            const me = users.find((u: any) => u.id === id);
            if (me) {
              setProfileInfo({ name: me.name, email: me.email });
            }
          }
        } catch {
          // Non-blocking fallback
        }
      }
    } catch {
      setRole(null);
      setUserId(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAuth();
  }, []);

  const isAdmin = role === 'admin';
  const isManagerOrAdmin = role === 'admin' || role === 'manager';

  return (
    <AuthContext.Provider
      value={{
        role,
        userId,
        userName,
        userEmail,
        loading,
        isAdmin,
        isManagerOrAdmin,
        setProfileInfo,
        clearProfileInfo,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
