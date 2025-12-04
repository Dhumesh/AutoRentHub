import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import LoadingSpinner from '../components/common/LoadingSpinner'; // You already have this component

const EmailVerificationPage = () => {
  // State to manage the verification status
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  // Get the token from the URL (e.g., /verify-email/:token)
  const { token } = useParams();
  const navigate = useNavigate();

  // This useEffect hook runs once when the component mounts
  useEffect(() => {
    const verifyUserEmail = async () => {
      if (!token) {
        setMessage('No verification token provided.');
        setIsError(true);
        setLoading(false);
        return;
      }

      try {
        // Make the API call to your backend's verifyEmail endpoint
        const response = await axios.get(`/api/auth/verify-email/${token}`);
        
        // Handle success
        setMessage(response.data.message);
        setIsError(false);
        toast.success(response.data.message);

      } catch (error) {
        // Handle errors (e.g., token is expired or invalid)
        const errorMessage = error.response?.data?.message || 'Verification failed. Please try again.';
        setMessage(errorMessage);
        setIsError(true);
        toast.error(errorMessage);
      } finally {
        // Stop the loading indicator
        setLoading(false);
      }
    };

    verifyUserEmail();
  }, [token]); // The effect depends on the token

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="max-w-md w-full text-center space-y-6 bg-white p-10 rounded-xl shadow-lg">
        <h2 className="text-3xl font-extrabold text-gray-900">
          Account Verification
        </h2>

        {loading ? (
          <div>
            <p className="text-gray-600">Verifying your email, please wait...</p>
            <div className="mt-4">
              <LoadingSpinner />
            </div>
          </div>
        ) : (
          <div>
            <p className={`text-lg ${isError ? 'text-red-600' : 'text-green-600'}`}>
              {message}
            </p>
            
            {!isError && (
              <button
                onClick={() => navigate('/login')}
                className="mt-6 group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
              >
                Proceed to Login
              </button>
            )}

            {isError && (
                 <Link 
                    to="/login" 
                    className="mt-6 inline-block font-medium text-indigo-600 hover:text-indigo-500"
                >
                    Back to Login
                </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default EmailVerificationPage;