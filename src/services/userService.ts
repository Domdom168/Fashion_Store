import api from './api';
import {type User } from '../types/user';

export const fetchAllUsers = async (): Promise<User[]> => {
  const response = await api.get('/Users');
  return response.data;
};

export const deleteUser = async (id: number): Promise<void> => {
  await api.delete(`/Users/${id}`);
};