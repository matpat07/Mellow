import { supabase } from '@/lib/supabaseClient';

export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  });
  if (error) console.error('Google Login Error:', error.message);
}


// Step 1: Send the 6-digit OTP to the student's email
export async function sendEmailOtp(email) {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true, // auto-registers new students
    },
  });
  return { error };
}

// Step 2: Verify the 6-digit code they typed in
export async function verifyEmailOtp(email, token) {
  const { data, error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: 'email',
  });
  return { data, error };
}