import { requireSupabase } from './client';

export async function signUpStudent({ email, password, fullName }) {
  const supabase = requireSupabase();
  // Role is always forced to 'student' on self-registration; DB trigger also enforces this.
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  });
  if (error) throw error;
  return data;
}

export async function signInWithPassword({ email, password }) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const supabase = requireSupabase();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function fetchUserProfile(userId) {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, status, avatar_url, created_at')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data;
}
