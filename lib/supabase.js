import { createClient } from '@supabase/supabase-js'

const supabaseUrl = "https://bmbecxwbuacwuwcoumgz.supabase.co"
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJtYmVjeHdidWFjd3V3Y291bWd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3NDYzMTQsImV4cCI6MjA4ODMyMjMxNH0.iTizZ3DCke4iLJAMmIah1fNEuhs-pIUCxzhGuGnO1u0"

export const supabase = createClient(supabaseUrl, supabaseKey)