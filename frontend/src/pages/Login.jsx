import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowRight, Lock, Activity } from 'lucide-react';

const Login = () => {
  const { loginWithProvider, error } = useAuth();
  const navigate = useNavigate();
  const [customEmailSuffix, setCustomEmailSuffix] = useState('developer');
  const [loading, setLoading] = useState(false);
  const [localErr, setLocalErr] = useState('');

  const initiateOAuth = (provider) => {
    // Standard OAuth 2.0 URLs - will fail if credentials are not configured but are the real flow URLs
    let url = '';
    const redirectUri = `http://localhost:3000/auth/callback/${provider}`;
    
    if (provider === 'google') {
      const clientId = 'google-client-id'; // Fallback or loaded from build variables if available
      url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=email%20profile`;
    } else {
      const clientId = 'github-client-id';
      url = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=user:email`;
    }
    
    window.location.href = url;
  };

  const handleMockLogin = async (provider) => {
    setLoading(true);
    setLocalErr('');
    try {
      // e.g. mock-google-code-developer
      const mockCode = `mock-${provider}-code-${customEmailSuffix}`;
      await loginWithProvider(provider, mockCode);
      navigate('/');
    } catch (err) {
      setLocalErr(err.message || 'Mock login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b15] font-sans relative overflow-hidden flex flex-col justify-center items-center px-4">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/4 -translate-y-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl"></div>
      <div className="absolute bottom-1/4 right-1/4 translate-y-1/2 translate-x-1/2 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl"></div>

      <div className="w-full max-w-md z-15">
        {/* Brand header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3.5 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-2xl shadow-indigo-500/25 shadow-lg mb-4 transform hover:rotate-6 transition-all duration-300">
            <Activity className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight font-sans">InsightFlow</h1>
          <p className="text-gray-400 mt-2 text-sm font-light">SaaS Web Analytics & Multi-Tenant Engine</p>
        </div>

        {/* Card */}
        <div className="glass rounded-3xl p-8 border border-white/5 relative shadow-2xl">
          <h2 className="text-xl font-semibold text-white mb-6 tracking-wide">Sign In to Dashboard</h2>

          {/* Errors */}
          {(error || localErr) && (
            <div className="mb-6 bg-red-950/30 border border-red-500/30 text-red-300 text-sm p-4 rounded-xl flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-red-500 rounded-full shrink-0"></span>
              <p>{localErr || error}</p>
            </div>
          )}

          {/* Social Logins */}
          <div className="space-y-3.5 mb-8">
            <button
              onClick={() => initiateOAuth('google')}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 bg-white/5 hover:bg-white/10 active:bg-white/5 text-gray-200 border border-white/5 py-3 px-4 rounded-xl text-sm font-medium transition-all duration-200 shadow-sm"
            >
              {/* Google Icon SVG */}
              <svg className="h-4.5 w-4.5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 12-4.52z" />
              </svg>
              Sign In with Google
            </button>

            <button
              onClick={() => initiateOAuth('github')}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 bg-white/5 hover:bg-white/10 active:bg-white/5 text-gray-200 border border-white/5 py-3 px-4 rounded-xl text-sm font-medium transition-all duration-200 shadow-sm"
            >
              {/* Github Icon SVG */}
              <svg className="h-4.5 w-4.5 fill-current" viewBox="0 0 24 24">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
              </svg>
              Sign In with GitHub
            </button>
          </div>

          <div className="relative flex items-center justify-center my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/5"></div>
            </div>
            <span className="relative bg-[#101625] px-4 text-xs uppercase tracking-widest text-gray-500 font-medium">Local Dev Bypass</span>
          </div>

          {/* Dev Simulated Logins */}
          <div className="space-y-4 bg-indigo-950/20 border border-indigo-500/10 p-5 rounded-2xl">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">Simulated User Email Prefix</label>
              <div className="flex rounded-xl overflow-hidden bg-black/20 border border-white/5 focus-within:border-indigo-500/50 transition-all">
                <input 
                  type="text" 
                  value={customEmailSuffix}
                  onChange={(e) => setCustomEmailSuffix(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''))}
                  className="bg-transparent border-0 outline-none text-sm text-gray-200 py-2.5 px-3 flex-1 min-w-0" 
                  placeholder="developer"
                />
                <span className="bg-white/5 text-gray-400 text-xs py-2.5 px-3 flex items-center border-l border-white/5 shrink-0">@example.com</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleMockLogin('google')}
                disabled={loading}
                className="flex items-center justify-center gap-1.5 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 py-2.5 px-3 rounded-xl text-xs font-semibold border border-indigo-500/20 active:bg-indigo-600/10 transition-all duration-200"
              >
                Simulate Google
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                onClick={() => handleMockLogin('github')}
                disabled={loading}
                className="flex items-center justify-center gap-1.5 bg-violet-600/10 hover:bg-violet-600/20 text-violet-400 py-2.5 px-3 rounded-xl text-xs font-semibold border border-violet-500/20 active:bg-violet-600/10 transition-all duration-200"
              >
                Simulate GitHub
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <div className="flex gap-1.5 justify-center items-center text-[10px] text-gray-500 font-light">
              <Lock className="h-3 w-3 text-indigo-500/40" />
              Creates local session storing a mock OAuth token
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
