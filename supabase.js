import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://yefyrctlxhamkazyqfeh.supabase.co'
const SUPABASE_KEY = 'sb_publishable_bCtQTiXAziw0GOeuxncQQA_DsFOBAJ0'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
