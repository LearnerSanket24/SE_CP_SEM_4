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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      actors: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          project_id: string
          type: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          project_id: string
          type?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          project_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "actors_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      entities: {
        Row: {
          attributes: Json
          created_at: string
          description: string | null
          id: string
          methods: Json
          name: string
          project_id: string
        }
        Insert: {
          attributes?: Json
          created_at?: string
          description?: string | null
          id?: string
          methods?: Json
          name: string
          project_id: string
        }
        Update: {
          attributes?: Json
          created_at?: string
          description?: string | null
          id?: string
          methods?: Json
          name?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entities_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      estimates: {
        Row: {
          complexity_score: number
          cost_high: number
          cost_low: number
          effort_person_months: number
          project_id: string
          team_recommendation: Json
          timeline_weeks: number
          total_actors: number
          total_entities: number
          total_requirements: number
          updated_at: string
        }
        Insert: {
          complexity_score?: number
          cost_high?: number
          cost_low?: number
          effort_person_months?: number
          project_id: string
          team_recommendation?: Json
          timeline_weeks?: number
          total_actors?: number
          total_entities?: number
          total_requirements?: number
          updated_at?: string
        }
        Update: {
          complexity_score?: number
          cost_high?: number
          cost_low?: number
          effort_person_months?: number
          project_id?: string
          team_recommendation?: Json
          timeline_weeks?: number
          total_actors?: number
          total_entities?: number
          total_requirements?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "estimates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          created_at: string
          description: string | null
          hourly_rate: number
          id: string
          name: string
          srs_filename: string | null
          srs_text: string | null
          status: Database["public"]["Enums"]["project_status"]
          team_size: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          hourly_rate?: number
          id?: string
          name: string
          srs_filename?: string | null
          srs_text?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          team_size?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          hourly_rate?: number
          id?: string
          name?: string
          srs_filename?: string | null
          srs_text?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          team_size?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      relationships: {
        Row: {
          created_at: string
          from_entity: string
          id: string
          label: string | null
          project_id: string
          to_entity: string
          type: string
        }
        Insert: {
          created_at?: string
          from_entity: string
          id?: string
          label?: string | null
          project_id: string
          to_entity: string
          type?: string
        }
        Update: {
          created_at?: string
          from_entity?: string
          id?: string
          label?: string | null
          project_id?: string
          to_entity?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "relationships_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      requirements: {
        Row: {
          complexity: Database["public"]["Enums"]["req_complexity"]
          created_at: string
          description: string
          id: string
          priority: string
          project_id: string
          req_id: string
          type: Database["public"]["Enums"]["req_type"]
        }
        Insert: {
          complexity?: Database["public"]["Enums"]["req_complexity"]
          created_at?: string
          description: string
          id?: string
          priority?: string
          project_id: string
          req_id: string
          type?: Database["public"]["Enums"]["req_type"]
        }
        Update: {
          complexity?: Database["public"]["Enums"]["req_complexity"]
          created_at?: string
          description?: string
          id?: string
          priority?: string
          project_id?: string
          req_id?: string
          type?: Database["public"]["Enums"]["req_type"]
        }
        Relationships: [
          {
            foreignKeyName: "requirements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      risks: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          mitigation: string | null
          project_id: string
          severity: Database["public"]["Enums"]["risk_severity"]
          title: string
        }
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          id?: string
          mitigation?: string | null
          project_id: string
          severity?: Database["public"]["Enums"]["risk_severity"]
          title: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          mitigation?: string | null
          project_id?: string
          severity?: Database["public"]["Enums"]["risk_severity"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "risks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      sprints: {
        Row: {
          created_at: string
          duration_weeks: number
          goals: string | null
          id: string
          modules: Json
          name: string
          project_id: string
          sprint_number: number
        }
        Insert: {
          created_at?: string
          duration_weeks?: number
          goals?: string | null
          id?: string
          modules?: Json
          name: string
          project_id: string
          sprint_number: number
        }
        Update: {
          created_at?: string
          duration_weeks?: number
          goals?: string | null
          id?: string
          modules?: Json
          name?: string
          project_id?: string
          sprint_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      project_status: "draft" | "processing" | "ready" | "error"
      req_complexity: "low" | "medium" | "high"
      req_type: "functional" | "non_functional" | "constraint" | "assumption"
      risk_severity: "low" | "medium" | "high" | "critical"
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
      project_status: ["draft", "processing", "ready", "error"],
      req_complexity: ["low", "medium", "high"],
      req_type: ["functional", "non_functional", "constraint", "assumption"],
      risk_severity: ["low", "medium", "high", "critical"],
    },
  },
} as const
