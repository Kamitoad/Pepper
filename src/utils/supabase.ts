import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
const supabaseUrl = 'https://csjevyffbtmhhkcvswyu.supabase.co';
const supabaseAnonKey =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNzamV2eWZmYnRtaGhrY3Zzd3l1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDQ1NjEzNDYsImV4cCI6MjA2MDEzNzM0Nn0.Pk7a0Mc3zRKBxiLzDaPakz4CvnPSCe2iv7OSbA8Pvyc';
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
