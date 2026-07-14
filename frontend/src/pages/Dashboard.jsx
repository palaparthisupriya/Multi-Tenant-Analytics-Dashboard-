import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import { 
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, AreaChart, Area
} from 'recharts';
import { 
  LogOut, Plus, RefreshCw, Activity, Layers, Users, MousePointer, 
  Globe, Play, Settings, Database, FolderCheck, Sparkles 
} from 'lucide-react';

const Dashboard = () => {
  const { 
    user, workspaces, activeWorkspace, logout, createWorkspace, selectWorkspace 
  } = useAuth();

  const [summary, setSummary] = useState(null);
  const [timeseries, setTimeseries] = useState([]);
  const [period, setPeriod] = useState('7d');
  const [loadingMetrics, setLoadingMetrics] = useState(false);
  const [errorMetrics, setErrorMetrics] = useState('');
  
  // Workspace creation
  const [showCreateWs, setShowCreateWs] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [creatingWs, setCreatingWs] = useState(false);
  const [createWsErr, setCreateWsErr] = useState('');

  // Simulator telemetry parameters
  const [simulating, setSimulating] = useState(false);
  const [customEvent, setCustomEvent] = useState('custom_action');
  const [customPayload, setCustomPayload] = useState('{\n  "visitor_id": "sim-user-1",\n  "status": "success"\n}');
  const [simStatus, setSimStatus] = useState('');

  // Fetch all analytics dashboard metrics
  const fetchMetrics = useCallback(async (slug) => {
    if (!slug) return;
    setLoadingMetrics(true);
    setErrorMetrics('');
    try {
      const [sumRes, tsRes] = await Promise.all([
        apiClient.get(`/api/w/${slug}/dashboard/summary/`),
        apiClient.get(`/api/w/${slug}/dashboard/timeseries/?period=${period}`)
      ]);
      setSummary(sumRes.data);
      setTimeseries(tsRes.data);
    } catch (err) {
      setErrorMetrics(err.response?.data?.detail || err.response?.data?.error || 'Failed to fetch analytics metrics.');
    } finally {
      setLoadingMetrics(false);
    }
  }, [period]);

  useEffect(() => {
    if (activeWorkspace) {
      fetchMetrics(activeWorkspace.slug);
    }
  }, [activeWorkspace, period, fetchMetrics]);

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    setCreatingWs(true);
    setCreateWsErr('');
    try {
      await createWorkspace(newWsName);
      setNewWsName('');
      setShowCreateWs(false);
    } catch (err) {
      setCreateWsErr(err.message || 'Failed to create workspace.');
    } finally {
      setCreatingWs(false);
    }
  };

  const handleTriggerTelemetry = async (name, payload = {}) => {
    if (!activeWorkspace) return;
    setSimulating(true);
    setSimStatus('');
    try {
      // Auto inject visitor_id unless specified
      const finalPayload = {
        visitor_id: `v_mock_${Math.floor(Math.random() * 10) + 1}`,
        ...payload
      };

      await apiClient.post(`/api/w/${activeWorkspace.slug}/events/`, {
        event: name,
        payload: finalPayload
      });
      setSimStatus(`Event "${name}" triggered successfully! Refreshing charts...`);
      setTimeout(() => setSimStatus(''), 4000);
      await fetchMetrics(activeWorkspace.slug);
    } catch (err) {
      setSimStatus(`Failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setSimulating(false);
    }
  };

  const handleTriggerCustomTelemetry = async (e) => {
    e.preventDefault();
    if (!activeWorkspace) return;
    try {
      const parsed = JSON.parse(customPayload);
      await handleTriggerTelemetry(customEvent, parsed);
    } catch (err) {
      setSimStatus(`Invalid payload: ${err.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b15] font-sans antialiased text-gray-200 pb-12">
      {/* Top Navbar */}
      <header className="glass sticky top-0 z-40 border-b border-white/5 py-4 px-6 md:px-12 flex justify-between items-center shadow-lg">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-tr from-indigo-500 to-violet-500 rounded-xl shadow-indigo-500/10 shadow-md">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white hidden md:inline">InsightFlow</span>
        </div>

        {/* Workspace Switcher */}
        <div className="flex items-center gap-4">
          {activeWorkspace ? (
            <div className="relative flex items-center bg-white/5 border border-white/5 rounded-xl px-3 py-1.5 focus-within:border-indigo-500/50">
              <Layers className="h-4 w-4 text-indigo-400 mr-2" />
              <select 
                value={activeWorkspace.slug} 
                onChange={(e) => {
                  const ws = workspaces.find(w => w.slug === e.target.value);
                  if (ws) selectWorkspace(ws);
                }}
                className="bg-transparent border-0 outline-none text-sm font-medium pr-8 text-gray-200 cursor-pointer appearance-none"
              >
                {workspaces.map(ws => (
                  <option key={ws.id} value={ws.slug} className="bg-[#0b0f19] text-gray-200">
                    {ws.name}
                  </option>
                ))}
              </select>
              <div className="absolute right-3 pointer-events-none text-gray-400 text-xs">▼</div>
            </div>
          ) : (
            <span className="text-xs text-yellow-500 font-medium">No Workspaces Found</span>
          )}

          <button 
            onClick={() => setShowCreateWs(true)} 
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs py-2 px-3.5 rounded-xl transition-all shadow-md shadow-indigo-500/15"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New Workspace</span>
          </button>
        </div>

        {/* User Info & Logout */}
        <div className="flex items-center gap-4 border-l border-white/5 pl-4 md:pl-6">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-sm font-semibold text-gray-200">{user?.name || user?.email}</span>
            <span className="text-[10px] text-gray-500 capitalize">{user?.provider} Account</span>
          </div>
          <img 
            src={user?.avatar_url || 'https://lh3.googleusercontent.com/a/default'} 
            alt="User avatar" 
            className="h-9 w-9 rounded-xl border border-white/10 shadow-sm"
          />
          <button 
            onClick={logout} 
            title="Log Out"
            className="p-2 border border-white/5 bg-white/5 hover:bg-red-950/30 hover:border-red-500/20 rounded-xl text-gray-400 hover:text-red-400 transition-all"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-6 md:px-12 mt-8">
        
        {/* Workspace Creation Form / Modal overlay */}
        {showCreateWs && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="glass max-w-md w-full rounded-2xl p-6 border border-white/10 shadow-2xl">
              <h3 className="text-lg font-bold text-white mb-4">Create New Tenant Workspace</h3>
              {createWsErr && (
                <div className="mb-4 bg-red-950/20 border border-red-500/30 text-red-300 text-xs p-3 rounded-lg">
                  {createWsErr}
                </div>
              )}
              <form onSubmit={handleCreateWorkspace} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-1.5">Workspace Name</label>
                  <input 
                    type="text" 
                    required
                    value={newWsName}
                    onChange={(e) => setNewWsName(e.target.value)}
                    className="w-full bg-black/30 border border-white/5 rounded-xl py-2.5 px-3 text-sm text-white outline-none focus:border-indigo-500/50" 
                    placeholder="Acme Analytics"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button 
                    type="button" 
                    onClick={() => setShowCreateWs(false)}
                    className="px-4 py-2 border border-white/5 hover:bg-white/5 rounded-xl text-xs font-medium text-gray-300"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={creatingWs}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-all disabled:opacity-50"
                  >
                    {creatingWs ? 'Creating...' : 'Create Workspace'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Empty State Instructions */}
        {workspaces.length === 0 && (
          <div className="glass max-w-xl mx-auto rounded-3xl p-8 border border-white/5 text-center mt-12 shadow-xl">
            <FolderCheck className="h-12 w-12 text-indigo-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white">Create a Workspace</h2>
            <p className="text-gray-400 text-sm mt-2 mb-6">
              Welcome to InsightFlow! To begin tracking site telemetries, create your first multi-tenant workspace context.
            </p>
            <button 
              onClick={() => setShowCreateWs(true)} 
              className="py-3 px-6 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl tracking-wide transition-all shadow-lg"
            >
              Get Started
            </button>
          </div>
        )}

        {workspaces.length > 0 && (
          <div className="space-y-8">
            
            {/* Header info */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <span className="text-xs font-extrabold text-indigo-400 uppercase tracking-widest font-sans">Tenant Profile</span>
                <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">{activeWorkspace?.name}</h1>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => activeWorkspace && fetchMetrics(activeWorkspace.slug)}
                  className="flex items-center gap-1.5 py-2 px-3 border border-white/5 bg-white/5 hover:bg-white/10 text-xs font-semibold rounded-xl transition-all"
                  title="Manual Cache Refresh"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingMetrics ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <div className="flex rounded-xl bg-white/5 p-1 border border-white/5">
                  {['24h', '7d', '30d'].map(p => (
                    <button
                      key={p}
                      onClick={() => setPeriod(p)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
                        period === p ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      {p.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Error indicators */}
            {errorMetrics && (
              <div className="w-full bg-red-950/20 border border-red-500/30 text-red-300 text-sm p-4 rounded-2xl">
                {errorMetrics}
              </div>
            )}

            {/* KPI Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Event count */}
              <div className="glass rounded-2xl p-6 border border-white/5 shadow-md flex items-center gap-5">
                <div className="p-4 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl text-indigo-400">
                  <Database className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Total Ingested Events</p>
                  <h3 className="text-3xl font-extrabold text-white mt-1">
                    {loadingMetrics ? '...' : summary?.total_events ?? 0}
                  </h3>
                </div>
              </div>

              {/* Unique Visitors */}
              <div className="glass rounded-2xl p-6 border border-white/5 shadow-md flex items-center gap-5">
                <div className="p-4 bg-violet-600/10 border border-violet-500/20 rounded-2xl text-violet-400">
                  <Users className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Unique Users</p>
                  <h3 className="text-3xl font-extrabold text-white mt-1">
                    {loadingMetrics ? '...' : summary?.unique_visitors ?? 0}
                  </h3>
                </div>
              </div>

              {/* Status */}
              <div className="glass rounded-2xl p-6 border border-white/5 shadow-md flex items-center gap-5">
                <div className="p-4 bg-emerald-600/10 border border-emerald-500/20 rounded-2xl text-emerald-400">
                  <FolderCheck className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Multi-Tenant Status</p>
                  <h3 className="text-md font-bold text-white mt-1">
                    Isolated to: <span className="text-emerald-400 font-mono font-medium">{activeWorkspace?.slug}</span>
                  </h3>
                </div>
              </div>
            </div>

            {/* Middle Section: Timeseries Graph & Telemetry Simulator */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Timeseries Graph chart */}
              <div className="glass lg:col-span-2 rounded-3xl p-6 border border-white/5 shadow-xl flex flex-col">
                <h3 className="text-lg font-bold text-white mb-4 tracking-wide font-sans flex items-center gap-2">
                  <Activity className="h-4.5 w-4.5 text-indigo-400" />
                  Events Trend Over Time
                </h3>
                <div className="h-64 mt-2 w-full">
                  {timeseries.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-gray-500 text-sm">
                      No telemetry logs in chosen time scale. Click Simulator options below to feed events.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={timeseries}>
                        <defs>
                          <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(255,255,255,0.03)" vertical={false} />
                        <XAxis 
                          dataKey="date" 
                          stroke="#4b5563" 
                          fontSize={11}
                          tickLine={false} 
                          axisLine={false}
                        />
                        <YAxis 
                          stroke="#4b5563"
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                          allowDecimals={false}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#111827', 
                            borderColor: 'rgba(255,255,255,0.08)',
                            borderRadius: '12px',
                            color: '#e5e7eb'
                          }} 
                        />
                        <Area 
                          type="monotone" 
                          dataKey="count" 
                          stroke="#6366f1" 
                          strokeWidth={2.5}
                          fillOpacity={1}
                          fill="url(#colorCount)" 
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Telemetry Simulator panel */}
              <div className="glass rounded-3xl p-6 border border-white/5 shadow-xl flex flex-col">
                <h3 className="text-lg font-bold text-white mb-1.5 tracking-wide flex items-center gap-2">
                  <Sparkles className="h-4.5 w-4.5 text-violet-400" />
                  Telemetry Simulator
                </h3>
                <p className="text-xs text-gray-400 font-light mb-4">
                  Simulate visitor navigation and activities. Fires POST payloads into: <code className="text-indigo-400 font-mono">/api/w/{activeWorkspace?.slug}/events/</code>.
                </p>

                {simStatus && (
                  <div className="mb-4 bg-indigo-950/30 border border-indigo-500/20 text-indigo-300 text-xs p-3 rounded-xl">
                    {simStatus}
                  </div>
                )}

                {/* Preconfigured Telemetries */}
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleTriggerTelemetry('page_view', { page: '/' })}
                      disabled={simulating}
                      className="flex items-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 active:bg-white/5 text-xs text-gray-200 transition-all font-semibold border border-white/5 text-left disabled:opacity-50"
                    >
                      <Play className="h-3 w-3 text-indigo-400 fill-current" />
                      Home Page
                    </button>
                    <button
                      onClick={() => handleTriggerTelemetry('page_view', { page: '/pricing' })}
                      disabled={simulating}
                      className="flex items-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 active:bg-white/5 text-xs text-gray-200 transition-all font-semibold border border-white/5 text-left disabled:opacity-50"
                    >
                      <Play className="h-3 w-3 text-indigo-400 fill-current" />
                      Pricing Page
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleTriggerTelemetry('click_cta', { target: 'navbar_signup' })}
                      disabled={simulating}
                      className="flex items-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 active:bg-white/5 text-xs text-gray-200 transition-all font-semibold border border-white/5 text-left disabled:opacity-50"
                    >
                      <MousePointer className="h-3 w-3 text-violet-400" />
                      CTA Signup
                    </button>
                    <button
                      onClick={() => handleTriggerTelemetry('purchase', { item: 'pro_monthly', price: 29.00 })}
                      disabled={simulating}
                      className="flex items-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 active:bg-white/5 text-xs text-gray-200 transition-all font-semibold border border-white/5 text-left disabled:opacity-50"
                    >
                      <Database className="h-3 w-3 text-violet-400" />
                      Purchase Event
                    </button>
                  </div>
                </div>

                {/* Custom Telemetries Form */}
                <div className="relative flex items-center justify-center my-5">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/5"></div>
                  </div>
                  <span className="relative bg-[#101625] px-3.5 text-[10px] uppercase tracking-widest text-gray-500 font-medium">Or Send Custom Event</span>
                </div>

                <form onSubmit={handleTriggerCustomTelemetry} className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Event Name</label>
                    <input 
                      type="text" 
                      value={customEvent}
                      onChange={(e) => setCustomEvent(e.target.value)}
                      className="w-full bg-black/20 border border-white/5 rounded-xl py-2 px-3 text-xs text-white outline-none focus:border-indigo-500/50 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">JSON Payload</label>
                    <textarea 
                      value={customPayload}
                      onChange={(e) => setCustomPayload(e.target.value)}
                      rows="3"
                      className="w-full bg-black/20 border border-white/5 rounded-xl py-2 px-3 text-xs text-white outline-none focus:border-indigo-500/50 font-mono resize-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={simulating}
                    className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-semibold transition-all shadow-md shadow-violet-500/15"
                  >
                    {simulating ? 'Firing telemetry...' : 'Ingest Custom Event'}
                  </button>
                </form>
              </div>

            </div>

            {/* Bottom Pages stats */}
            <div className="glass rounded-3xl p-6 border border-white/5 shadow-xl">
              <h3 className="text-lg font-bold text-white mb-4 tracking-wide flex items-center gap-2">
                <Globe className="h-4.5 w-4.5 text-indigo-400" />
                Top Pages by Page Views
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-400">
                  <thead className="text-xs uppercase bg-white/5 text-gray-300 font-semibold">
                    <tr>
                      <th scope="col" className="px-6 py-3.5 rounded-l-xl">Route Address</th>
                      <th scope="col" className="px-6 py-3.5 rounded-r-xl text-right">View Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!summary?.top_pages || summary.top_pages.length === 0 ? (
                      <tr>
                        <td colSpan="2" className="px-6 py-8 text-center text-gray-500 font-light">
                          No page views registered yet. Trigger Page Views in the Telemetry Simulator to see results.
                        </td>
                      </tr>
                    ) : (
                      summary.top_pages.map((item, idx) => (
                        <tr 
                          key={idx} 
                          className="border-b border-white/5 hover:bg-white/5 transition-all"
                        >
                          <td className="px-6 py-3.5 font-mono text-xs text-gray-200">{item.page}</td>
                          <td className="px-6 py-3.5 text-right font-semibold text-indigo-400">{item.views} views</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
