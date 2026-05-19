export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  age?: number;
  phone?: string;
  address?: Address;
  role: 'user' | 'admin' | 'moderator';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUser {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  age?: number;
  phone?: string;
  address?: Address;
  role: 'user' | 'admin' | 'moderator';
  isActive: boolean;
}

export interface UpdateUser {
  username?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  age?: number;
  phone?: string;
  address?: Address;
  role?: 'user' | 'admin' | 'moderator';
  isActive?: boolean;
}
