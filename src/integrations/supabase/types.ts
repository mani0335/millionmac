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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      exercises: {
        Row: {
          category: string
          created_at: string
          cues: string[]
          difficulty: string
          easier: string
          equipment: string
          harder: string
          id: string
          mistakes: string[]
          name: string
          primary_muscles: string[]
          secondary_muscles: string[]
          slug: string
          sort_order: number
          steps: string[]
          summary: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          cues?: string[]
          difficulty: string
          easier: string
          equipment: string
          harder: string
          id?: string
          mistakes?: string[]
          name: string
          primary_muscles?: string[]
          secondary_muscles?: string[]
          slug: string
          sort_order?: number
          steps?: string[]
          summary: string
        }
        Update: {
          category?: string
          created_at?: string
          cues?: string[]
          difficulty?: string
          easier?: string
          equipment?: string
          harder?: string
          id?: string
          mistakes?: string[]
          name?: string
          primary_muscles?: string[]
          secondary_muscles?: string[]
          slug?: string
          sort_order?: number
          steps?: string[]
          summary?: string
        }
        Relationships: []
      }
      food_logs: {
        Row: {
          created_at: string
          food_id: string
          id: string
          log_date: string
          meal: string
          servings: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          food_id: string
          id?: string
          log_date: string
          meal: string
          servings: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          food_id?: string
          id?: string
          log_date?: string
          meal?: string
          servings?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_logs_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      foods: {
        Row: {
          carbs_100g: number
          created_at: string
          diet: string
          fat_100g: number
          fiber_100g: number | null
          food_group: string
          id: string
          image_url: string | null
          kcal_100g: number
          micros_100g: NonNullable<Json>
          name: string
          protein_100g: number
          serving_grams: number
          serving_label: string
          slug: string
          sort_order: number
          source: string
          source_id: string | null
          source_name: string | null
        }
        ComputedFields: never
        Insert: {
          carbs_100g: number
          created_at?: string
          diet: string
          fat_100g: number
          fiber_100g?: number | null
          food_group: string
          id?: string
          image_url?: string | null
          kcal_100g: number
          micros_100g?: NonNullable<Json>
          name: string
          protein_100g: number
          serving_grams: number
          serving_label: string
          slug: string
          sort_order?: number
          source?: string
          source_id?: string | null
          source_name?: string | null
        }
        Update: {
          carbs_100g?: number
          created_at?: string
          diet?: string
          fat_100g?: number
          fiber_100g?: number | null
          food_group?: string
          id?: string
          image_url?: string | null
          kcal_100g?: number
          micros_100g?: NonNullable<Json>
          name?: string
          protein_100g?: number
          serving_grams?: number
          serving_label?: string
          slug?: string
          sort_order?: number
          source?: string
          source_id?: string | null
          source_name?: string | null
        }
        Relationships: []
      }
      habit_logs: {
        Row: {
          created_at: string
          habit_id: string
          id: string
          log_date: string
          note: string | null
          status: string
          updated_at: string
          user_id: string
          value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          habit_id: string
          id?: string
          log_date: string
          note?: string | null
          status: string
          updated_at?: string
          user_id?: string
          value?: number
        }
        Update: {
          created_at?: string
          habit_id?: string
          id?: string
          log_date?: string
          note?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "habit_logs_habit_id_fkey"
            columns: ["habit_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["id"]
          },
        ]
      }
      habits: {
        Row: {
          category: string
          color: string
          created_at: string
          description: string | null
          id: string
          name: string
          schedule_days: number[]
          schedule_type: string
          start_date: string
          status: string
          target: number
          time_of_day: string
          tracking_type: string
          unit: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          color?: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          schedule_days?: number[]
          schedule_type?: string
          start_date?: string
          status?: string
          target?: number
          time_of_day?: string
          tracking_type?: string
          unit?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          category?: string
          color?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          schedule_days?: number[]
          schedule_type?: string
          start_date?: string
          status?: string
          target?: number
          time_of_day?: string
          tracking_type?: string
          unit?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          activity_level: string | null
          allergies: string | null
          birth_year: number | null
          created_at: string
          diet_preference: string | null
          fitness_goal: string | null
          focus_areas: string[]
          full_name: string | null
          height_cm: number | null
          id: string
          lifestyle: string | null
          onboarded_at: string | null
          peak_time: string | null
          sex: string | null
          sleep_time: string | null
          target_weight_kg: number | null
          timezone: string
          updated_at: string
          wake_time: string | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          activity_level?: string | null
          allergies?: string | null
          birth_year?: number | null
          created_at?: string
          diet_preference?: string | null
          fitness_goal?: string | null
          focus_areas?: string[]
          full_name?: string | null
          height_cm?: number | null
          id: string
          lifestyle?: string | null
          onboarded_at?: string | null
          peak_time?: string | null
          sex?: string | null
          sleep_time?: string | null
          target_weight_kg?: number | null
          timezone?: string
          updated_at?: string
          wake_time?: string | null
          weight_kg?: number | null
        }
        Update: {
          activity_level?: string | null
          allergies?: string | null
          birth_year?: number | null
          created_at?: string
          diet_preference?: string | null
          fitness_goal?: string | null
          focus_areas?: string[]
          full_name?: string | null
          height_cm?: number | null
          id?: string
          lifestyle?: string | null
          onboarded_at?: string | null
          peak_time?: string | null
          sex?: string | null
          sleep_time?: string | null
          target_weight_kg?: number | null
          timezone?: string
          updated_at?: string
          wake_time?: string | null
          weight_kg?: number | null
        }
        Relationships: []
      }
      water_logs: {
        Row: {
          created_at: string
          id: string
          log_date: string
          ml: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          log_date: string
          ml: number
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          log_date?: string
          ml?: number
          user_id?: string
        }
        Relationships: []
      }
      workout_plan_items: {
        Row: {
          exercise_id: string
          id: string
          plan_id: string
          position: number
          reps: string
          rest_seconds: number
          sets: number
        }
        ComputedFields: never
        Insert: {
          exercise_id: string
          id?: string
          plan_id: string
          position: number
          reps: string
          rest_seconds: number
          sets: number
        }
        Update: {
          exercise_id?: string
          id?: string
          plan_id?: string
          position?: number
          reps?: string
          rest_seconds?: number
          sets?: number
        }
        Relationships: [
          {
            foreignKeyName: "workout_plan_items_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_plan_items_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_plans: {
        Row: {
          created_at: string
          focus: string
          id: string
          level: string
          minutes: number
          name: string
          slug: string
          sort_order: number
          summary: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          focus: string
          id?: string
          level: string
          minutes: number
          name: string
          slug: string
          sort_order?: number
          summary: string
        }
        Update: {
          created_at?: string
          focus?: string
          id?: string
          level?: string
          minutes?: number
          name?: string
          slug?: string
          sort_order?: number
          summary?: string
        }
        Relationships: []
      }
      workout_sessions: {
        Row: {
          created_at: string
          finished_at: string | null
          id: string
          log_date: string
          name: string
          plan_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          finished_at?: string | null
          id?: string
          log_date: string
          name: string
          plan_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          finished_at?: string | null
          id?: string
          log_date?: string
          name?: string
          plan_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_sessions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sets: {
        Row: {
          created_at: string
          exercise_id: string
          id: string
          reps: number
          session_id: string
          user_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exercise_id: string
          id?: string
          reps: number
          session_id: string
          user_id?: string
          weight_kg?: number | null
        }
        Update: {
          created_at?: string
          exercise_id?: string
          id?: string
          reps?: number
          session_id?: string
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_sets_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sets_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_session_totals"
            referencedColumns: ["session_id"]
          },
          {
            foreignKeyName: "workout_sets_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      workout_session_totals: {
        Row: {
          exercise_count: number | null
          reps: number | null
          session_id: string | null
          set_count: number | null
          user_id: string | null
          volume_kg: number | null
        }
        ComputedFields: never
        Relationships: []
      }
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
