// src/pages/VerifyEmailPage.jsx

import React, { useState, useEffect, useRef } from 'react'; // 1. Import useRef
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import LoadingSpinner from '../components/common/LoadingSpinner';

const VerifyEmailPage = () => {
  const { token } = useParams();
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('Verifying your account, please wait...');

  // 2. Create a ref to track if the effect has already run
  const effectRan = useRef(false);

  useEffect(() => {
    // 3. Check the flag. In StrictMode, this will be true on the second run.
    if (effectRan.current === true) {
      return; // Stop the effect from running a second time
    }

    if (!token) {
      setStatus('error');
      setMessage('No verification token found. The link may be broken.');
      return;
    }

    const verifyToken = async () => {
      try {
        const response = await axios.get(`/api/auth/verify/${token}`);
        setStatus('success');
        setMessage(response.data.message);
      } catch (error) {
        setStatus('error');
        setMessage(error.response?.data?.message || 'Verification failed. The link may be invalid or expired.');
      }
    };

    verifyToken();

    // 4. Set the flag to true after the first run.
    return () => {
      effectRan.current = true;
    };
  }, [token]); // 5. The dependency array is now clean and stable

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <div className="max-w-md w-full space-y-8 text-center p-8 bg-white shadow-lg rounded-lg">
        {status === 'verifying' && (
          <div>
            <LoadingSpinner />
            <h2 className="mt-6 text-2xl font-bold text-gray-900">{message}</h2>
          </div>
        )}

        {status === 'success' && (
          <div>
            <h2 className="text-3xl font-extrabold text-green-600">Verification Successful!</h2>
            <p className="mt-4 text-gray-600">{message}</p>
            <Link
              to="/login"
              className="mt-8 inline-block w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              Proceed to Login
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div>
            <h2 className="text-3xl font-extrabold text-red-600">Verification Failed</h2>
            <p className="mt-4 text-gray-600">{message}</p>
            <Link
              to="/register"
              className="mt-8 inline-block w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gray-600 hover:bg-gray-700"
            >
              Return to Registration
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default VerifyEmailPage;