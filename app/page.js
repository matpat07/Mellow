'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import LoginModal from '@/components/LoginModal';

export default function TestLoginPage() {
  const [showLogin, setShowLogin] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Check if already logged in on load
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Listen for login/logout changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-[#FAF6F0] text-[#3B261D] p-6">
      <h1 className="text-3xl font-extrabold mb-2">Mellow</h1>
      <p className="text-sm text-[#3B261D]/70 mb-6">Auth Test Page</p>

      {user ? (
        <div className="bg-white p-6 rounded-2xl shadow-md text-center max-w-sm w-full border border-[#3B261D]/10">
          <p className="text-sm text-green-700 font-semibold mb-1">✅ Logged In Successfully</p>
          <p className="font-bold text-lg break-all mb-4">{user.email}</p>
          <button
            onClick={handleLogout}
            className="w-full bg-[#3B261D] text-white font-semibold py-2.5 rounded-xl hover:opacity-90 transition"
          >
            Sign Out
          </button>
        </div>
      ) : (
        <button
          onClick={() => setShowLogin(true)}
          className="bg-[#953A90] text-white font-semibold px-6 py-3 rounded-xl shadow hover:bg-[#7e307a] transition"
        >
          Sign In
        </button>
      )}

      <LoginModal
        isOpen={showLogin}
        onClose={() => setShowLogin(false)}
        onSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          setShowLogin(false);
        }}
      />
    </main>
  );
}