import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/auth.api';
import {
  type AdminPermissions,
  DEFAULT_ADMIN_PERMISSIONS,
  isAnyAdminRole,
  type UserRole,
} from '../permissions/permissions.constants';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  assignedDistrict?: string;
  assignedTehsil?: string;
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
    const savedName = localStorage.getItem('app_user_name') || '';
    const savedEmail = localStorage.getItem('app_user_email') || '';
    const savedDistrict = localStorage.getItem('app_user_district') || '';
    const savedTehsil = localStorage.getItem('app_user_tehsil') || '';

    if (savedRole === 'USER') {
      return {
        id: 'usr-01',
        name: savedName || 'अतिथि (Guest User)',
        email: savedEmail || 'user@damamisamaj.org',
        role: 'USER',
      };
    }

    return {
      id: `usr-${savedRole.toLowerCase()}-01`,
      name:
        savedName ||
        (savedRole === 'SUPERADMIN'
          ? 'सुपर एडमिन'
          : savedRole === 'TEHSIL_ADMIN'
            ? 'तहसील एडमिन'
            : savedRole === 'DISTRICT_ADMIN'
              ? 'जिला एडमिन'
              : 'रमेश शर्मा (एडमिन)'),
      email: savedEmail || `${savedRole.toLowerCase()}@damamisamaj.org`,
      role: savedRole,
      assignedDistrict: savedDistrict,
      assignedTehsil: savedTehsil,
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
    if (res.user.permissions) {
      setPermissions(res.user.permissions);
    }

    return res.user;
  };

  const logout = async (): Promise<void> => {
    try {
      await authApi.logout();
    } finally {
      // Clear frontend authentication state
      localStorage.removeItem('auth_token');
      localStorage.removeItem('app_user_role');
      localStorage.removeItem('app_user_name');
      localStorage.removeItem('app_user_email');
      localStorage.removeItem('app_user_district');
      localStorage.removeItem('app_user_tehsil');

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
        isAuthenticated: isAnyAdminRole(role),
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

