import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://urkauniwhkwngvxgzyng.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVya2F1bml3aGt3bmd2eGd6eW5nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ2ODUxNDIsImV4cCI6MjA5MDI2MTE0Mn0.MPHKdudCiRbKRIt_fXoG0KxgPKncxFezo6PhEdxP_ZI';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
