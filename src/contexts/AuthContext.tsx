import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/auth.api';
import {
  type AdminPermissions,
  DEFAULT_ADMIN_PERMISSIONS,
  type UserRole,
} from '../permissions/permissions.constants';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

interface AuthContextType {
  user: AuthUser | null;
  role: UserRole;
  permissions: AdminPermissions;
  isAuthenticated: boolean;
  login: (
    identifier: string,
    role?: UserRole,
    password?: string
  ) => Promise<AuthUser>;
  logout: () => Promise<void>;
  switchRole: (newRole: UserRole) => void;
  updateAdminPermissions: (newPermissions: AdminPermissions) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [role, setRole] = useState<UserRole>(() => {
    const saved = localStorage.getItem('app_user_role');
    return (saved as UserRole) || 'USER';
  });

  const [user, setUser] = useState<AuthUser | null>(() => {
    const savedRole =
      (localStorage.getItem('app_user_role') as UserRole) || 'USER';

    if (savedRole === 'USER') {
      return {
        id: 'usr-01',
        name: 'अतिथि (Guest User)',
        email: 'user@damamisamaj.org',
        role: 'USER',
      };
    }

    return {
      id: `usr-${savedRole.toLowerCase()}-01`,
      name:
        savedRole === 'SUPERADMIN'
          ? 'सुपर एडमिन'
          : 'रमेश शर्मा (एडमिन)',
      email: `${savedRole.toLowerCase()}@damamisamaj.org`,
      role: savedRole,
    };
  });

  const [permissions, setPermissions] = useState<AdminPermissions>(() => {
    const savedPerms = localStorage.getItem('app_admin_permissions');

    return savedPerms
      ? JSON.parse(savedPerms)
      : DEFAULT_ADMIN_PERMISSIONS;
  });

  useEffect(() => {
    localStorage.setItem('app_user_role', role);
  }, [role]);

  useEffect(() => {
    localStorage.setItem(
      'app_admin_permissions',
      JSON.stringify(permissions)
    );
  }, [permissions]);

  const login = async (
    identifier: string,
    targetRole: UserRole = 'ADMIN',
    password?: string
  ) => {
    const res = await authApi.login(
      identifier,
      targetRole,
      password
    );
// console.log(res)
    setUser(res.user);
    setRole(res.user.role);

    return res.user;
  };

  const logout = async (): Promise<void> => {
    try {
      await authApi.logout();
    } finally {
      // Clear frontend authentication state
      localStorage.removeItem('auth_token');
      localStorage.removeItem('app_user_role');

      setRole('USER');

      setUser({
        id: 'usr-01',
        name: 'अतिथि (Guest User)',
        email: 'user@damamisamaj.org',
        role: 'USER',
      });
    }
  };

  const switchRole = (newRole: UserRole) => {
    const newName =
      newRole === 'SUPERADMIN'
        ? 'सुपर एडमिन'
        : newRole === 'ADMIN'
        ? 'रमेश शर्मा (एडमिन)'
        : 'शिवम कुमार';

    setUser({
      id: `usr-${newRole.toLowerCase()}-01`,
      name: newName,
      email: `${newRole.toLowerCase()}@damamisamaj.org`,
      role: newRole,
    });

    setRole(newRole);
  };

  const updateAdminPermissions = (
    newPermissions: AdminPermissions
  ) => {
    setPermissions(newPermissions);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        permissions,
        isAuthenticated:
          role === 'ADMIN' || role === 'SUPERADMIN',
        login,
        logout,
        switchRole,
        updateAdminPermissions,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider'
    );
  }

  return context;
};

