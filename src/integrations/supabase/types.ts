export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          activity_date: string
          activity_type: string
          allowed_pet_sizes: string[] | null
          city: string | null
          created_at: string
          creator_id: string
          currency: string
          description: string | null
          id: string
          image_url: string | null
          latitude: number | null
          location: string
          longitude: number | null
          max_participants: number | null
          merchant_id: string | null
          pet_type_restrictions: string[] | null
          postcode: string | null
          price_cents: number
          required_vaccination_status: string | null
          review_flag_count: number
          review_notes: string | null
          review_status: string
          reviewed_at: string | null
          social_requirements: Json | null
          state: string | null
          title: string
          updated_at: string
        }
        Insert: {
          activity_date: string
          activity_type?: string
          allowed_pet_sizes?: string[] | null
          city?: string | null
          created_at?: string
          creator_id: string
          currency?: string
          description?: string | null
          id?: string
          image_url?: string | null
          latitude?: number | null
          location: string
          longitude?: number | null
          max_participants?: number | null
          merchant_id?: string | null
          pet_type_restrictions?: string[] | null
          postcode?: string | null
          price_cents?: number
          required_vaccination_status?: string | null
          review_flag_count?: number
          review_notes?: string | null
          review_status?: string
          reviewed_at?: string | null
          social_requirements?: Json | null
          state?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          activity_date?: string
          activity_type?: string
          allowed_pet_sizes?: string[] | null
          city?: string | null
          created_at?: string
          creator_id?: string
          currency?: string
          description?: string | null
          id?: string
          image_url?: string | null
          latitude?: number | null
          location?: string
          longitude?: number | null
          max_participants?: number | null
          merchant_id?: string | null
          pet_type_restrictions?: string[] | null
          postcode?: string | null
          price_cents?: number
          required_vaccination_status?: string | null
          review_flag_count?: number
          review_notes?: string | null
          review_status?: string
          reviewed_at?: string | null
          social_requirements?: Json | null
          state?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_activities_merchant"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          activity_id: string
          content: string
          created_at: string
          id: string
          parent_comment_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          activity_id: string
          content: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          activity_id?: string
          content?: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          group_id: string
          id: string
          joined_at: string
          role: string
          user_id: string
        }
        Insert: {
          group_id: string
          id?: string
          joined_at?: string
          role?: string
          user_id: string
        }
        Update: {
          group_id?: string
          id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_posts: {
        Row: {
          author_id: string
          content: string
          created_at: string
          group_id: string
          id: string
          image_urls: string[] | null
          is_pinned: boolean
          post_type: string
          title: string | null
          updated_at: string
        }
        Insert: {
          author_id: string
          content: string
          created_at?: string
          group_id: string
          id?: string
          image_urls?: string[] | null
          is_pinned?: boolean
          post_type?: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string
          group_id?: string
          id?: string
          image_urls?: string[] | null
          is_pinned?: boolean
          post_type?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_posts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          allowed_pet_sizes: string[] | null
          avatar_url: string | null
          city: string | null
          created_at: string
          creator_id: string
          description: string | null
          group_type: string
          id: string
          is_public: boolean
          location: string | null
          max_members: number | null
          name: string
          pet_type_restrictions: string[] | null
          postcode: string | null
          required_vaccination_status: string | null
          review_notes: string | null
          review_status: string
          reviewed_at: string | null
          social_requirements: Json | null
          state: string | null
          updated_at: string
        }
        Insert: {
          allowed_pet_sizes?: string[] | null
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          creator_id: string
          description?: string | null
          group_type?: string
          id?: string
          is_public?: boolean
          location?: string | null
          max_members?: number | null
          name: string
          pet_type_restrictions?: string[] | null
          postcode?: string | null
          required_vaccination_status?: string | null
          review_notes?: string | null
          review_status?: string
          reviewed_at?: string | null
          social_requirements?: Json | null
          state?: string | null
          updated_at?: string
        }
        Update: {
          allowed_pet_sizes?: string[] | null
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          creator_id?: string
          description?: string | null
          group_type?: string
          id?: string
          is_public?: boolean
          location?: string | null
          max_members?: number | null
          name?: string
          pet_type_restrictions?: string[] | null
          postcode?: string | null
          required_vaccination_status?: string | null
          review_notes?: string | null
          review_status?: string
          reviewed_at?: string | null
          social_requirements?: Json | null
          state?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      merchant_members: {
        Row: {
          created_at: string
          id: string
          merchant_id: string
          role: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          merchant_id: string
          role?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          merchant_id?: string
          role?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_members_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchants: {
        Row: {
          address: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          description: string | null
          id: string
          logo_url: string | null
          name: string
          owner_id: string
          status: string
          updated_at: string
          verification_status: string
          website_url: string | null
        }
        Insert: {
          address?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          logo_url?: string | null
          name: string
          owner_id: string
          status?: string
          updated_at?: string
          verification_status?: string
          website_url?: string | null
        }
        Update: {
          address?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          owner_id?: string
          status?: string
          updated_at?: string
          verification_status?: string
          website_url?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          data: Json | null
          id: string
          message: string
          read_at: string | null
          related_id: string | null
          related_type: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          data?: Json | null
          id?: string
          message: string
          read_at?: string | null
          related_id?: string | null
          related_type?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: Json | null
          id?: string
          message?: string
          read_at?: string | null
          related_id?: string | null
          related_type?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          activity_id: string
          amount_cents: number
          created_at: string
          currency: string
          id: string
          merchant_id: string | null
          paid_at: string | null
          payment_provider: string | null
          payment_reference: string | null
          refunded_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          activity_id: string
          amount_cents: number
          created_at?: string
          currency?: string
          id?: string
          merchant_id?: string | null
          paid_at?: string | null
          payment_provider?: string | null
          payment_reference?: string | null
          refunded_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          activity_id?: string
          amount_cents?: number
          created_at?: string
          currency?: string
          id?: string
          merchant_id?: string | null
          paid_at?: string | null
          payment_provider?: string | null
          payment_reference?: string | null
          refunded_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      pets: {
        Row: {
          age_months: number | null
          age_years: number | null
          avatar_url: string | null
          breed: string | null
          created_at: string
          gender: string | null
          id: string
          is_friendly_with_cats: boolean | null
          is_friendly_with_children: boolean | null
          is_friendly_with_dogs: boolean | null
          medical_notes: string | null
          name: string
          owner_id: string
          personality_traits: string[] | null
          size_category: string | null
          updated_at: string
          vaccination_status: string | null
          weight_kg: number | null
        }
        Insert: {
          age_months?: number | null
          age_years?: number | null
          avatar_url?: string | null
          breed?: string | null
          created_at?: string
          gender?: string | null
          id?: string
          is_friendly_with_cats?: boolean | null
          is_friendly_with_children?: boolean | null
          is_friendly_with_dogs?: boolean | null
          medical_notes?: string | null
          name: string
          owner_id: string
          personality_traits?: string[] | null
          size_category?: string | null
          updated_at?: string
          vaccination_status?: string | null
          weight_kg?: number | null
        }
        Update: {
          age_months?: number | null
          age_years?: number | null
          avatar_url?: string | null
          breed?: string | null
          created_at?: string
          gender?: string | null
          id?: string
          is_friendly_with_cats?: boolean | null
          is_friendly_with_children?: boolean | null
          is_friendly_with_dogs?: boolean | null
          medical_notes?: string | null
          name?: string
          owner_id?: string
          personality_traits?: string[] | null
          size_category?: string | null
          updated_at?: string
          vaccination_status?: string | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pets_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      refunds: {
        Row: {
          amount_cents: number
          created_at: string
          id: string
          order_id: string
          processed_at: string | null
          reason: string | null
          status: string
        }
        Insert: {
          amount_cents: number
          created_at?: string
          id?: string
          order_id: string
          processed_at?: string | null
          reason?: string | null
          status?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          id?: string
          order_id?: string
          processed_at?: string | null
          reason?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "refunds_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      registrations: {
        Row: {
          activity_id: string
          created_at: string
          emergency_contact: string | null
          id: string
          order_id: string | null
          owner_name: string
          phone: string | null
          special_notes: string | null
          user_id: string
        }
        Insert: {
          activity_id: string
          created_at?: string
          emergency_contact?: string | null
          id?: string
          order_id?: string | null
          owner_name: string
          phone?: string | null
          special_notes?: string | null
          user_id: string
        }
        Update: {
          activity_id?: string
          created_at?: string
          emergency_contact?: string | null
          id?: string
          order_id?: string | null
          owner_name?: string
          phone?: string | null
          special_notes?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_registrations_order"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registrations_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      pets_public: {
        Row: {
          age_months: number | null
          age_years: number | null
          avatar_url: string | null
          breed: string | null
          created_at: string | null
          gender: string | null
          id: string | null
          is_friendly_with_cats: boolean | null
          is_friendly_with_children: boolean | null
          is_friendly_with_dogs: boolean | null
          name: string | null
          personality_traits: string[] | null
          size_category: string | null
          vaccination_status: string | null
        }
        Insert: {
          age_months?: number | null
          age_years?: number | null
          avatar_url?: string | null
          breed?: string | null
          created_at?: string | null
          gender?: string | null
          id?: string | null
          is_friendly_with_cats?: boolean | null
          is_friendly_with_children?: boolean | null
          is_friendly_with_dogs?: boolean | null
          name?: string | null
          personality_traits?: string[] | null
          size_category?: string | null
          vaccination_status?: string | null
        }
        Update: {
          age_months?: number | null
          age_years?: number | null
          avatar_url?: string | null
          breed?: string | null
          created_at?: string | null
          gender?: string | null
          id?: string | null
          is_friendly_with_cats?: boolean | null
          is_friendly_with_children?: boolean | null
          is_friendly_with_dogs?: boolean | null
          name?: string | null
          personality_traits?: string[] | null
          size_category?: string | null
          vaccination_status?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      create_activity_order: {
        Args: { activity_id_param: string }
        Returns: {
          activity_id: string
          amount_cents: number
          created_at: string
          currency: string
          id: string
          merchant_id: string | null
          paid_at: string | null
          payment_provider: string | null
          payment_reference: string | null
          refunded_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_refund: {
        Args: {
          amount_cents_param: number
          order_id_param: string
          reason_param: string
        }
        Returns: {
          amount_cents: number
          created_at: string
          id: string
          order_id: string
          processed_at: string | null
          reason: string | null
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "refunds"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      mark_order_paid: {
        Args: { order_id_param: string }
        Returns: {
          activity_id: string
          amount_cents: number
          created_at: string
          currency: string
          id: string
          merchant_id: string | null
          paid_at: string | null
          payment_provider: string | null
          payment_reference: string | null
          refunded_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
