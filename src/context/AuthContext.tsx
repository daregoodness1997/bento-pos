import type { ReactElement } from 'react';
import type { Role } from 'types/store';
import { useStore } from './StoreContext';

export interface AuthUser {
  email: string;
  initials: string;
  name: string;
  role: Role;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  locked: boolean;
  pin: string;
  login: (email: string, password: string) => boolean;
  bootstrapOwner: (input: {
    name: string;
    email: string;
    password: string;
    pin: string;
  }) => boolean;
  logout: () => void;
  lock: () => void;
  unlock: (pin: string) => boolean;
  setPin: (currentPin: string, nextPin: string) => boolean;
}

export const DEFAULT_PIN = '1234';

export const AuthProvider = ({ children }: { children: ReactElement }) =>
  children;

export const useAuth = (): AuthContextValue => {
  const {
    currentUser,
    data,
    login,
    bootstrapOwner,
    logout,
    lock,
    unlock,
    setPin,
  } = useStore();

  return {
    user: currentUser
      ? {
          email: currentUser.email,
          initials: currentUser.initials,
          name: currentUser.name,
          role: currentUser.role,
        }
      : null,
    isAuthenticated: currentUser !== null,
    locked: data.locked,
    pin: currentUser?.pin ?? DEFAULT_PIN,
    login,
    bootstrapOwner,
    logout,
    lock,
    unlock,
    setPin,
  };
};

export default AuthProvider;
