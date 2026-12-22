import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://itvludquzqkghcvynfzo.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_hoRXljB20ePLvKFkP_GntA_8c59CtMq';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export const CLASS_ID = 'class105';
