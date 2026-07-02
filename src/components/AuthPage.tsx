import React, { useState } from "react";
import { LogIn, UserPlus, Sparkles, Database } from "lucide-react";
import { api } from "../api";

interface AuthPageProps {
  onAuthSuccess: (token: string, user: { id: string; email: string; name: string }) => void;
  onMockAccess: () => void;
  dbStatus: { databaseType: string; isConfigured: boolean; instructions: any };
}

export default function AuthPage({ onAuthSuccess, onMockAccess, dbStatus }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        const data = await api.login(email, password);
        onAuthSuccess(data.token, data.user);
      } else {
        const data = await api.signup(email, password, name);
        onAuthSuccess(data.token, data.user);
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf9f6] flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <h1 className="font-display text-4xl font-bold text-[#12423f] tracking-tight">
          Digital Notebook
        </h1>
        <p className="mt-2 text-sm text-[#404847]">
          A serene space for creative writing, goals, and daily focus
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm rounded-xl sm:px-10 border border-[#e8e2d9] ambient-shadow">
          {error && (
            <div className="mb-4 bg-[#ffdad6] text-[#93000a] p-3 rounded-lg text-sm font-medium">
              {error}
            </div>
          )}

          <form className="space-y-6" onSubmit={handleSubmit}>
            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-[#404847]">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-[#c0c8c6] rounded-lg shadow-sm focus:outline-none focus:ring-1 focus:ring-[#12423f] focus:border-[#12423f] bg-[#faf9f6] text-sm"
                  placeholder="e.g. Julian"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-[#404847]">
                Email Address or Mobile Number
              </label>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-[#c0c8c6] rounded-lg shadow-sm focus:outline-none focus:ring-1 focus:ring-[#12423f] focus:border-[#12423f] bg-[#faf9f6] text-sm"
                placeholder="e.g. julian@notebook.com or +1 234-567-890"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#404847]">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-[#c0c8c6] rounded-lg shadow-sm focus:outline-none focus:ring-1 focus:ring-[#12423f] focus:border-[#12423f] bg-[#faf9f6] text-sm"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-[#12423f] hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#12423f] cursor-pointer transition-all duration-200"
            >
              {loading ? (
                "Processing..."
              ) : isLogin ? (
                <span className="flex items-center gap-2">
                  <LogIn className="w-4 h-4" /> Sign In
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4" /> Sign Up
                </span>
              )}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-[#12423f] hover:underline cursor-pointer"
            >
              {isLogin ? "Need an account? Sign up" : "Already have an account? Sign in"}
            </button>
          </div>

          <div className="relative mt-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#e8e2d9]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-[#404847]">Or test immediately</span>
            </div>
          </div>

          <button
            onClick={onMockAccess}
            className="mt-4 w-full flex justify-center items-center gap-2 py-2 px-4 border border-[#12423f] text-[#12423f] rounded-lg text-sm font-medium bg-[#e8e2d9]/40 hover:bg-[#e8e2d9]/70 cursor-pointer transition-all duration-200"
          >
            <Sparkles className="w-4 h-4 text-[#12423f]" />
            Explore as Guest (No Setup Required)
          </button>
        </div>

        {/* Database Status Info panel */}
        <div className="mt-6 p-4 bg-[#f4f3f1] border border-[#e8e2d9] rounded-xl text-xs text-[#404847] shadow-sm">
          <div className="flex items-center gap-2 font-semibold text-[#12423f] mb-2">
            <Database className="w-4 h-4" />
            Database Status Check
          </div>
          <p className="mb-1 text-xs">
            <strong>Active Mode:</strong> {dbStatus.databaseType.toUpperCase()}
          </p>
          <p className="text-[#707977] leading-relaxed text-[11px]">
            {dbStatus.instructions.current}
          </p>
          {dbStatus.databaseType === "local" && (
            <div className="mt-3 pt-2 border-t border-[#c0c8c6] text-[10px] text-[#707977] leading-relaxed">
              💡 <strong>Want direct database integration?</strong> Set <code>SUPABASE_URL</code> + <code>SUPABASE_KEY</code> OR <code>MONGODB_URI</code> in your Secrets panel. The Express server connects automatically on reload!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
