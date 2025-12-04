// src/context/AuthContext.js

import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { authService } from '../services/authService';
import { useLocalStorage } from '../hooks/useLocalStorage'; // Assuming this hook exists

const AuthContext = createContext();

const initialState = {
  user: null,
  token: null,
  loading: true, // Start true, as we need to check localStorage
  error: null
};

const authReducer = (state, action) => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        loading: false,
        error: null
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        token: null,
        loading: false,
        error: null
      };
    case 'UPDATE_USER':
      // Ensure local storage is updated by the caller (or service) before this
      return {
        ...state,
        user: { ...state.user, ...action.payload }
      };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);
  const [storedToken, setStoredToken, removeStoredToken] = useLocalStorage('autorenthub_token', null);
  const [storedUser, setStoredUser, removeStoredUser] = useLocalStorage('autorenthub_user', null);

  // This function remains unchanged
  useEffect(() => {
    let isMounted = true;
    const initializeAuth = async () => {
      if (storedToken && storedUser) {
        authService.setAuthToken(storedToken);
        try {
          const response = await authService.getCurrentUser();
          if (isMounted) {
            dispatch({
              type: 'LOGIN_SUCCESS',
              payload: { user: response.data.user, token: storedToken }
            });
          }
        } catch (error) {
          if (isMounted) {
            authService.logout();
            dispatch({ type: 'LOGOUT' });
          }
        }
      } else {
        if (isMounted) {
          dispatch({ type: 'SET_LOADING', payload: false });
        }
      }
    };
    initializeAuth();
    return () => {
      isMounted = false;
    };
  }, [storedToken, storedUser]);

  // This function remains unchanged
  const login = async (email, password) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'CLEAR_ERROR' });
    try {
      const response = await authService.login({ email, password });
      const { user, token } = response;
      setStoredToken(token);
      setStoredUser(user);
      authService.setAuthToken(token);
      dispatch({
        type: 'LOGIN_SUCCESS',
        payload: { user, token }
      });
      return user;
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Login failed';
      dispatch({ type: 'SET_ERROR', payload: errorMessage });
      throw error;
    }
  };

  // --- THIS IS THE ONLY FUNCTION THAT IS MODIFIED ---
  const register = async (userData) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'CLEAR_ERROR' });

    try {
      // The API now returns a success message, not a user/token.
      // We don't log the user in. We just pass this response back to the form.
      const response = await authService.register(userData);
      return response; 
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Registration failed';
      dispatch({ type: 'SET_ERROR', payload: errorMessage });
      // Re-throw the error so the form's catch block can display it
      throw new Error(errorMessage);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  // This function remains unchanged
  const logout = () => {
    removeStoredToken();
    removeStoredUser();
    authService.clearAuthToken();
    dispatch({ type: 'LOGOUT' });
  };

  // This function remains unchanged
  const updateUser = (userData) => {
    setStoredUser({ ...storedUser, ...userData });
    dispatch({ type: 'UPDATE_USER', payload: userData });
  };

  // This function remains unchanged
  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const value = {
    ...state,
    login,
    register,
    logout,
    updateUser,
    clearError
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export { AuthContext };