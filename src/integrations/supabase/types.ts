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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      additionals: {
        Row: {
          created_at: string
          id: string
          name: string
          price_1_layer_1_slice: number
          price_1_layer_110_slices: number
          price_1_layer_15_slices: number
          price_1_layer_25_slices: number
          price_1_layer_35_slices: number
          price_1_layer_40_slices: number
          price_1_layer_5_slices: number
          price_1_layer_55_slices: number
          price_1_layer_60_slices: number
          price_1_layer_70_slices: number
          price_2_layer_1_slice: number
          price_2_layer_110_slices: number
          price_2_layer_15_slices: number
          price_2_layer_25_slices: number
          price_2_layer_35_slices: number
          price_2_layer_40_slices: number
          price_2_layer_5_slices: number
          price_2_layer_55_slices: number
          price_2_layer_60_slices: number
          price_2_layer_70_slices: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          price_1_layer_1_slice?: number
          price_1_layer_110_slices?: number
          price_1_layer_15_slices?: number
          price_1_layer_25_slices?: number
          price_1_layer_35_slices?: number
          price_1_layer_40_slices?: number
          price_1_layer_5_slices?: number
          price_1_layer_55_slices?: number
          price_1_layer_60_slices?: number
          price_1_layer_70_slices?: number
          price_2_layer_1_slice?: number
          price_2_layer_110_slices?: number
          price_2_layer_15_slices?: number
          price_2_layer_25_slices?: number
          price_2_layer_35_slices?: number
          price_2_layer_40_slices?: number
          price_2_layer_5_slices?: number
          price_2_layer_55_slices?: number
          price_2_layer_60_slices?: number
          price_2_layer_70_slices?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          price_1_layer_1_slice?: number
          price_1_layer_110_slices?: number
          price_1_layer_15_slices?: number
          price_1_layer_25_slices?: number
          price_1_layer_35_slices?: number
          price_1_layer_40_slices?: number
          price_1_layer_5_slices?: number
          price_1_layer_55_slices?: number
          price_1_layer_60_slices?: number
          price_1_layer_70_slices?: number
          price_2_layer_1_slice?: number
          price_2_layer_110_slices?: number
          price_2_layer_15_slices?: number
          price_2_layer_25_slices?: number
          price_2_layer_35_slices?: number
          price_2_layer_40_slices?: number
          price_2_layer_5_slices?: number
          price_2_layer_55_slices?: number
          price_2_layer_60_slices?: number
          price_2_layer_70_slices?: number
          updated_at?: string
        }
        Relationships: []
      }
      budget_items: {
        Row: {
          additional_selection: Json | null
          budget_id: string
          created_at: string
          dough_selection: Json | null
          filling_selections: Json | null
          flavor_selection: Json | null
          has_additional: boolean
          has_dough: boolean
          has_filling: boolean
          has_flavor: boolean
          id: string
          product_id: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_selection?: Json | null
          budget_id: string
          created_at?: string
          dough_selection?: Json | null
          filling_selections?: Json | null
          flavor_selection?: Json | null
          has_additional?: boolean
          has_dough?: boolean
          has_filling?: boolean
          has_flavor?: boolean
          id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          total_price?: number
          unit_price?: number
          updated_at?: string
        }
        Update: {
          additional_selection?: Json | null
          budget_id?: string
          created_at?: string
          dough_selection?: Json | null
          filling_selections?: Json | null
          flavor_selection?: Json | null
          has_additional?: boolean
          has_dough?: boolean
          has_filling?: boolean
          has_flavor?: boolean
          id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          total_price?: number
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_items_budget_id_fkey"
            columns: ["budget_id"]
            isOneToOne: false
            referencedRelation: "budgets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      budgets: {
        Row: {
          created_at: string
          customer_id: string | null
          event_date: string | null
          event_location: string | null
          event_time: string | null
          id: string
          other_items: NonNullable<Json>
          payment_method: string | null
          status: string
          total_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id?: string | null
          event_date?: string | null
          event_location?: string | null
          event_time?: string | null
          id?: string
          other_items?: NonNullable<Json>
          payment_method?: string | null
          status?: string
          total_value?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          event_date?: string | null
          event_location?: string | null
          event_time?: string | null
          id?: string
          other_items?: NonNullable<Json>
          payment_method?: string | null
          status?: string
          total_value?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "budgets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      cake_types: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          age: number | null
          created_at: string
          id: string
          name: string
          number: string | null
          social_media: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          age?: number | null
          created_at?: string
          id?: string
          name: string
          number?: string | null
          social_media?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          age?: number | null
          created_at?: string
          id?: string
          name?: string
          number?: string | null
          social_media?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      doughs: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      fillings: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      flavors: {
        Row: {
          created_at: string
          flavor_type: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          flavor_type?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          flavor_type?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      inventory_items: {
        Row: {
          category: string
          created_at: string
          edit_count: number
          id: string
          is_monitored: boolean
          name: string
          quantity: number
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          edit_count?: number
          id?: string
          is_monitored?: boolean
          name: string
          quantity?: number
          unit?: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          edit_count?: number
          id?: string
          is_monitored?: boolean
          name?: string
          quantity?: number
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      pricing_items: {
        Row: {
          created_at: string
          id: string
          name: string
          price: number
          quantity: number
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          price?: number
          quantity?: number
          unit?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          price?: number
          quantity?: number
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          created_at: string
          id: string
          name: string
          unit_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          unit_price?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          unit_price?: number
          updated_at?: string
        }
        Relationships: []
      }
      recipe_ingredients: {
        Row: {
          cost: number
          created_at: string
          id: string
          item_name: string
          pricing_item_id: string | null
          quantity_used: number
          recipe_id: string
          unit_used: string
        }
        ComputedFields: never
        Insert: {
          cost?: number
          created_at?: string
          id?: string
          item_name?: string
          pricing_item_id?: string | null
          quantity_used?: number
          recipe_id: string
          unit_used?: string
        }
        Update: {
          cost?: number
          created_at?: string
          id?: string
          item_name?: string
          pricing_item_id?: string | null
          quantity_used?: number
          recipe_id?: string
          unit_used?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_ingredients_pricing_item_id_fkey"
            columns: ["pricing_item_id"]
            isOneToOne: false
            referencedRelation: "pricing_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          created_at: string
          id: string
          name: string
          profit: number
          profit_margin: number
          total_cost: number
          unit_price: number
          updated_at: string
          yield: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          profit?: number
          profit_margin?: number
          total_cost?: number
          unit_price?: number
          updated_at?: string
          yield?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          profit?: number
          profit_margin?: number
          total_cost?: number
          unit_price?: number
          updated_at?: string
          yield?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
