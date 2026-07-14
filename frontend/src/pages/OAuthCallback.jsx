import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const OAuthCallback = () => {
  const { provider } = useParams();
  const [searchParams] = useSearchParams();
  const { loginWithProvider } = useAuth();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    const code = searchParams.get('code');
    if (!code) {
      setErrorMsg("No authorization code found in callback URL query parameters");
      return;
    }

    const exchangeCode = async () => {
      try {
        await loginWithProvider(provider, code);
        navigate('/');
      } catch (err) {
        setErrorMsg(err.message || 'OAuth token exchange failed');
      }
    };

    exchangeCode();
  }, [provider, searchParams]);

  if (errorMsg) {
    return (
      <div className="min-h-screen bg-[#070b15] flex flex-col justify-center items-center p-6 text-center">
        <div className="bg-red-950/40 border border-red-500/50 p-6 rounded-xl max-w-md w-full glass">
          <h2 className="text-xl font-semibold text-red-500 mb-2">Authentication Failed</h2>
          <p className="text-gray-300 text-sm mb-6">{errorMsg}</p>
          <button 
            onClick={() => navigate('/login')}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-all"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070b15] flex flex-col justify-center items-center">
      <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="mt-4 text-indigo-400 font-medium tracking-wide">Exchanging OAuth credentials with {provider}...</p>
    </div>
  );
};

export default OAuthCallback;
