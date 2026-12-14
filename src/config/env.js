export const env = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  appName: import.meta.env.VITE_APP_NAME || 'LexisExam',
  appUrl: import.meta.env.VITE_APP_URL || window.location.origin,
};

export const isSupabaseConfigured = Boolean(
  env.supabaseUrl &&
    env.supabaseAnonKey &&
    !env.supabaseUrl.includes('your-project-id') &&
    !env.supabaseAnonKey.includes('your-supabase-anon-key')
);
