const SUPABASE_URL = 'https://uavaxxslukdbfrmsjjkg.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVhdmF4eHNsdWtkYmZybXNqamtnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIzMTAwNTAsImV4cCI6MjA5Nzg4NjA1MH0.cF86InqNV4aTL_B4Lh4rkIjP1GiFDi6VQR0Ughr1FHc';

fetch(SUPABASE_URL + '/rest/v1/reviews?select=*&limit=1', {
    headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': 'Bearer ' + SUPABASE_ANON_KEY
    }
}).then(res => res.json()).then(data => console.log(data)).catch(console.error);
