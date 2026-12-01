// Generated from the database schema. Do not edit by hand:
// regenerate with `npm run db:types` after each migration (requires `npx supabase link` to the DEV project).
// This initial version matches the migrations in supabase/migrations up to 20261201000300.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      notes: {
        Row: {
          body: string
          created_at: string
          id: string
          owner_id: string
          title: string
        }
        Insert: {
          body?: string
          created_at?: string
          id?: string
          owner_id: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          owner_id?: string
          title?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          granted_at: string
          granted_by: string | null
          role: Database['public']['Enums']['app_role']
          user_id: string
        }
        Insert: {
          granted_at?: string
          granted_by?: string | null
          role: Database['public']['Enums']['app_role']
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          role?: Database['public']['Enums']['app_role']
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      has_role: {
        Args: { required: Database['public']['Enums']['app_role'] }
        Returns: boolean
      }
      set_user_roles: {
        Args: { target_user: string, new_roles: Database['public']['Enums']['app_role'][] }
        Returns: undefined
      }
    }
    Enums: {
      app_role: 'admin' | 'member'
    }
    CompositeTypes: { [_ in never]: never }
  }
}
