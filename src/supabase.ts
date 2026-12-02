import {createClient} from '@supabase/supabase-js';
// These are public browser credentials. Authorization is enforced by RLS.
export const supabase=createClient('https://heqbbmpwuczuqcenmesw.supabase.co','sb_publishable_dhhAe5lOubk3gSbeLlzzjA_ug_BKzZl',{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
