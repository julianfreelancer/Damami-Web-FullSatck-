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
  isAuthReady: boolean;
  login: (
    identifier: string,
    role?: UserRole,
    password?: string
  ) => Promise<AuthUser>;
  logout: () => Promise<void>;
  switchRole: (newRole: UserRole) => void;
  updateAdminPermissions: (newPermissions: AdminPermissions) => void;
}

const DEFAULT_GUEST_USER: AuthUser = {
  id: 'usr-01',
  name: 'अतिथि (Guest User)',
  email: 'user@damamisamaj.org',
  role: 'USER',
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [role, setRole] = useState<UserRole>('USER');
  const [user, setUser] = useState<AuthUser | null>(DEFAULT_GUEST_USER);
  const [permissions, setPermissions] = useState<AdminPermissions>(
    DEFAULT_ADMIN_PERMISSIONS
  );

  useEffect(() => {
    const savedRole =
      (localStorage.getItem('app_user_role') as UserRole) || 'USER';
    const savedName = localStorage.getItem('app_user_name') || '';
    const savedEmail = localStorage.getItem('app_user_email') || '';
    const savedDistrict = localStorage.getItem('app_user_district') || '';
    const savedTehsil = localStorage.getItem('app_user_tehsil') || '';

    setRole(savedRole);

    if (savedRole === 'USER') {
      setUser({
        id: 'usr-01',
        name: savedName || 'अतिथि (Guest User)',
        email: savedEmail || 'user@damamisamaj.org',
        role: 'USER',
      });
    } else {
      setUser({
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
      });
    }

    const savedPerms = localStorage.getItem('app_admin_permissions');
    if (savedPerms) {
      try {
        setPermissions(JSON.parse(savedPerms));
      } catch {
        localStorage.removeItem('app_admin_permissions');
        setPermissions(DEFAULT_ADMIN_PERMISSIONS);
      }
    }

    setIsAuthReady(true);
  }, []);

  useEffect(() => {
    if (!isAuthReady) return;
    localStorage.setItem('app_user_role', role);
  }, [role, isAuthReady]);

  useEffect(() => {
    if (!isAuthReady) return;
    localStorage.setItem(
      'app_admin_permissions',
      JSON.stringify(permissions)
    );
  }, [permissions, isAuthReady]);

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
        isAuthReady,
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

