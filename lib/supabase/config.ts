// Which Supabase project the CRM uses. Both values are public by design (the database rules protect
// the data), so they live here. Never put the *secret* key in this file or anywhere in the site.
// The CRM_* variables are only for testing against another database.
export const SUPABASE_URL = process.env.CRM_SUPABASE_URL || "https://fvgbqfnpzspqjbqomnep.supabase.co";
export const SUPABASE_KEY = process.env.CRM_SUPABASE_KEY || "sb_publishable_fOJgbtiOhRyZWjweffsYWg_zfyM-Bgb";
