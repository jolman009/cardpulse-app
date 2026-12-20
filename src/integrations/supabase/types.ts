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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      card_containers: {
        Row: {
          card_id: string
          container_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          container_id: string
          created_at?: string
          user_id?: string
        }
        Update: {
          card_id?: string
          container_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_containers_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_containers_container_id_fkey"
            columns: ["container_id"]
            isOneToOne: false
            referencedRelation: "containers"
            referencedColumns: ["id"]
          },
        ]
      }
      card_inspections: {
        Row: {
          card_id: string
          created_at: string
          id: string
          result: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string
          id?: string
          result: NonNullable<Json>
          user_id?: string
        }
        Update: {
          card_id?: string
          created_at?: string
          id?: string
          result?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_inspections_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
        ]
      }
      cards: {
        Row: {
          back_path: string | null
          card_number: string | null
          category: string | null
          cert_number: string | null
          condition: string | null
          created_at: string
          estimated_value: number | null
          for_trade: boolean
          front_path: string | null
          grade: string | null
          grading_company: string | null
          id: string
          manufacturer: string | null
          notes: string | null
          player: string
          purchase_price: number | null
          set_name: string | null
          team: string | null
          updated_at: string
          user_id: string
          value_note: string | null
          verification: Database["public"]["Enums"]["verification_status"]
          year: number | null
        }
        ComputedFields: never
        Insert: {
          back_path?: string | null
          card_number?: string | null
          category?: string | null
          cert_number?: string | null
          condition?: string | null
          created_at?: string
          estimated_value?: number | null
          for_trade?: boolean
          front_path?: string | null
          grade?: string | null
          grading_company?: string | null
          id?: string
          manufacturer?: string | null
          notes?: string | null
          player?: string
          purchase_price?: number | null
          set_name?: string | null
          team?: string | null
          updated_at?: string
          user_id?: string
          value_note?: string | null
          verification?: Database["public"]["Enums"]["verification_status"]
          year?: number | null
        }
        Update: {
          back_path?: string | null
          card_number?: string | null
          category?: string | null
          cert_number?: string | null
          condition?: string | null
          created_at?: string
          estimated_value?: number | null
          for_trade?: boolean
          front_path?: string | null
          grade?: string | null
          grading_company?: string | null
          id?: string
          manufacturer?: string | null
          notes?: string | null
          player?: string
          purchase_price?: number | null
          set_name?: string | null
          team?: string | null
          updated_at?: string
          user_id?: string
          value_note?: string | null
          verification?: Database["public"]["Enums"]["verification_status"]
          year?: number | null
        }
        Relationships: []
      }
      collection_shares: {
        Row: {
          container_id: string
          created_at: string
          id: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          container_id: string
          created_at?: string
          id?: string
          token?: string
          user_id?: string
        }
        Update: {
          container_id?: string
          created_at?: string
          id?: string
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collection_shares_container_id_fkey"
            columns: ["container_id"]
            isOneToOne: true
            referencedRelation: "containers"
            referencedColumns: ["id"]
          },
        ]
      }
      containers: {
        Row: {
          created_at: string
          id: string
          name: string
          type: Database["public"]["Enums"]["container_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          type?: Database["public"]["Enums"]["container_type"]
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          type?: Database["public"]["Enums"]["container_type"]
          user_id?: string
        }
        Relationships: []
      }
      valuations: {
        Row: {
          card_id: string
          id: string
          recorded_at: string
          source: string
          user_id: string
          value: number
        }
        ComputedFields: never
        Insert: {
          card_id: string
          id?: string
          recorded_at?: string
          source?: string
          user_id?: string
          value: number
        }
        Update: {
          card_id?: string
          id?: string
          recorded_at?: string
          source?: string
          user_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "valuations_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_shared_collection: { Args: { share_token: string }; Returns: Json }
      save_card_value: {
        Args: {
          p_card_id: string
          p_note?: string
          p_source: string
          p_value: number
        }
        Returns: undefined
      }
    }
    Enums: {
      container_type: "binder" | "box" | "slab_case" | "collection"
      verification_status:
        | "unverified"
        | "user_reported"
        | "graded"
        | "authenticated"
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
    Enums: {
      container_type: ["binder", "box", "slab_case", "collection"],
      verification_status: [
        "unverified",
        "user_reported",
        "graded",
        "authenticated",
      ],
    },
  },
} as const
