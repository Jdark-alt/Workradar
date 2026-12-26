// The one Supabase client. Both values are safe in the browser: the access rules protect the data.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Null when the settings are missing, so the app can say so instead of failing with a blank page.
export const db = url && key ? createClient(url, key) : null;
