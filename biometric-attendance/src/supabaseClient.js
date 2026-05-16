import { createClient } from '@supabase/supabase-js'

// Ang URL makita sa Settings > API sa Supabase
const supabaseUrl = 'https://rjnovicio143-pixel.supabase.co' 
// Ang Anon Key mao tong "sb_publishable_..." sa imong screenshot
const supabaseAnonKey = 'sb_publishable_aBmF_G8jEiqqJ109NQodrw_Lzj1B...' 

export const supabase = createClient(supabaseUrl, supabaseAnonKey)