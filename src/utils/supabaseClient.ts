import { createClient } from '@supabase/supabase-js';
import { FEATURES } from '../lib/features';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (FEATURES.supabase && (!supabaseUrl || !supabaseKey)) {
  console.warn('Supabase credentials missing! Check your .env.local file.');
}

// Disconnected: callers check FEATURES.supabase first. The placeholder only keeps imports valid.
const connected = FEATURES.supabase && supabaseUrl && supabaseKey;

export const supabase = createClient(
  connected ? supabaseUrl : 'http://supabase.disabled.invalid',
  connected ? supabaseKey : 'disabled'
);
