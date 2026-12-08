import { describe, it, expect } from 'vitest';
import authReducer, { clearError, updateUserDetails } from './authSlice';

describe('auth reducer', () => {
  const initialState = {
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  };

  it('should return the initial state', () => {
    expect(authReducer(undefined, { type: 'unknown' })).toEqual(initialState);
  });

  it('should clear error', () => {
    const stateWithError = { ...initialState, error: 'Something went wrong' };
    expect(authReducer(stateWithError, clearError())).toEqual(initialState);
  });

  it('should set user on login fulfilled', () => {
    const user = { id: 1, username: 'Test', email: 'test@test.com', role: 'USER' };
    const action = { type: 'auth/login/fulfilled', payload: user };
    const state = authReducer(initialState, action);

    expect(state.isAuthenticated).toBe(true);
    expect(state.user).toEqual(user);
    expect(state.isLoading).toBe(false);
  });

  it('should clear user on logout fulfilled', () => {
    const loggedInState = {
      ...initialState,
      isAuthenticated: true,
      user: { id: 1, username: 'Test', email: 'test@test.com', role: 'USER' },
    };
    const action = { type: 'auth/logout/fulfilled' };
    const state = authReducer(loggedInState, action);

    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
  });

  it('should update the signed-in user details', () => {
    const loggedInState = {
      ...initialState,
      isAuthenticated: true,
      user: { id: 1, username: 'Old name', email: 'old@test.com', role: 'USER' },
    };
    const state = authReducer(
      loggedInState,
      updateUserDetails({ username: 'New name', email: 'new@test.com' })
    );

    expect(state.user).toEqual({
      id: 1,
      username: 'New name',
      email: 'new@test.com',
      role: 'USER',
    });
  });
});
