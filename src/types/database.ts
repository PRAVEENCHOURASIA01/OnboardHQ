
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "activity_logs": {
                  Row: {
                    "action_type": string,"actor_id": string | null,"client_id": string,"created_at": string,"description": string,"id": string,"metadata": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "action_type": string,"actor_id"?: string | null,"client_id": string,"created_at"?: string,"description": string,"id"?: string,"metadata"?: NonNullable<Json>
                  }
                  Update: {
                    "action_type"?: string,"actor_id"?: string | null,"client_id"?: string,"created_at"?: string,"description"?: string,"id"?: string,"metadata"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_logs_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "client_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_logs_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    }
                  ]
                },"blockers": {
                  Row: {
                    "assigned_manager_id": string | null,"client_id": string,"created_at": string,"description": string | null,"id": string,"reported_at": string,"resolution_notes": string | null,"resolved_at": string | null,"severity": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_manager_id"?: string | null,"client_id": string,"created_at"?: string,"description"?: string | null,"id"?: string,"reported_at"?: string,"resolution_notes"?: string | null,"resolved_at"?: string | null,"severity"?: string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_manager_id"?: string | null,"client_id"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"reported_at"?: string,"resolution_notes"?: string | null,"resolved_at"?: string | null,"severity"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blockers_assigned_manager_id_fkey"
      columns: ["assigned_manager_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blockers_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "client_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blockers_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    }
                  ]
                },"clients": {
                  Row: {
                    "assigned_manager_id": string | null,"brand_name": string,"business_type": string | null,"completed_at": string | null,"contact_person": string,"created_at": string,"email": string,"id": string,"notes": string | null,"onboarding_status": string,"phone": string | null,"start_date": string,"target_completion_date": string | null,"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_manager_id"?: string | null,"brand_name": string,"business_type"?: string | null,"completed_at"?: string | null,"contact_person": string,"created_at"?: string,"email": string,"id"?: string,"notes"?: string | null,"onboarding_status"?: string,"phone"?: string | null,"start_date"?: string,"target_completion_date"?: string | null,"updated_at"?: string,"website"?: string | null
                  }
                  Update: {
                    "assigned_manager_id"?: string | null,"brand_name"?: string,"business_type"?: string | null,"completed_at"?: string | null,"contact_person"?: string,"created_at"?: string,"email"?: string,"id"?: string,"notes"?: string | null,"onboarding_status"?: string,"phone"?: string | null,"start_date"?: string,"target_completion_date"?: string | null,"updated_at"?: string,"website"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "clients_assigned_manager_id_fkey"
      columns: ["assigned_manager_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"internal_notes": {
                  Row: {
                    "author_id": string | null,"client_id": string,"content": string,"created_at": string,"id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"client_id": string,"content": string,"created_at"?: string,"id"?: string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string | null,"client_id"?: string,"content"?: string,"created_at"?: string,"id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "internal_notes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "internal_notes_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "client_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "internal_notes_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    }
                  ]
                },"onboarding_stage_templates": {
                  Row: {
                    "description": string,"stage_name": string,"stage_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"stage_name": string,"stage_order": number
                  }
                  Update: {
                    "description"?: string,"stage_name"?: string,"stage_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"onboarding_stages": {
                  Row: {
                    "assigned_manager_id": string | null,"client_id": string,"completed_at": string | null,"created_at": string,"description": string | null,"id": string,"stage_name": string,"stage_order": number,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_manager_id"?: string | null,"client_id": string,"completed_at"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"stage_name": string,"stage_order": number,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_manager_id"?: string | null,"client_id"?: string,"completed_at"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"stage_name"?: string,"stage_order"?: number,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "onboarding_stages_assigned_manager_id_fkey"
      columns: ["assigned_manager_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "onboarding_stages_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "client_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "onboarding_stages_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"email": string,"full_name": string,"id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"email": string,"full_name": string,"id": string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tasks": {
                  Row: {
                    "assigned_manager_id": string | null,"category": string,"client_id": string,"completed_at": string | null,"created_at": string,"description": string | null,"due_date": string | null,"id": string,"priority": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_manager_id"?: string | null,"category"?: string,"client_id": string,"completed_at"?: string | null,"created_at"?: string,"description"?: string | null,"due_date"?: string | null,"id"?: string,"priority"?: string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_manager_id"?: string | null,"category"?: string,"client_id"?: string,"completed_at"?: string | null,"created_at"?: string,"description"?: string | null,"due_date"?: string | null,"id"?: string,"priority"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tasks_assigned_manager_id_fkey"
      columns: ["assigned_manager_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tasks_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "client_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tasks_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "client_overview": {
                  Row: {
                    "assigned_manager_id": string | null,"brand_name": string,"business_type": string | null,"completed_at": string | null,"completed_stages": number,"contact_person": string,"created_at": string,"email": string,"id": string,"manager_name": string | null,"notes": string | null,"onboarding_status": string,"open_blockers": number,"phone": string | null,"progress": number | null,"start_date": string,"target_completion_date": string | null,"total_stages": number,"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "clients_assigned_manager_id_fkey"
      columns: ["assigned_manager_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "create_client_with_onboarding":
{ Args: { "p_assigned_manager_id"?: string,"p_brand_name": string,"p_business_type"?: string,"p_contact_person": string,"p_email": string,"p_notes"?: string,"p_phone"?: string,"p_start_date"?: string,"p_target_completion_date"?: string,"p_website"?: string }; Returns: string
                           },
"get_dashboard_metrics":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_onboarding_trend":
{ Args: { "p_months"?: number }; Returns: {
              "active": number,"completed": number,"month": string
            }[]
                           },
"is_valid_status_transition":
{ Args: { "p_from": string,"p_to": string }; Returns: boolean
                           },
"log_activity":
{ Args: { "p_action_type": string,"p_client_id": string,"p_description": string,"p_metadata"?: Json }; Returns: undefined
                           },
"status_label":
{ Args: { "p_status": string }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
