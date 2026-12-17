
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {

  "public": {
          Tables: {
            "ai_usage": {
                  Row: {
                    "created_at": string,"feature": string,"id": string,"input_tokens": number,"model": string | null,"output_tokens": number,"request_count": number,"store_id": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"feature": string,"id"?: string,"input_tokens"?: number,"model"?: string | null,"output_tokens"?: number,"request_count"?: number,"store_id": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"feature"?: string,"id"?: string,"input_tokens"?: number,"model"?: string | null,"output_tokens"?: number,"request_count"?: number,"store_id"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_usage_store_id_fkey"
      columns: ["store_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "created_at": string,"dedupe_key": string | null,"id": string,"is_read": boolean,"message": string,"metadata": Json | null,"recipient_id": string | null,"title": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"is_read"?: boolean,"message": string,"metadata"?: Json | null,"recipient_id"?: string | null,"title": string,"type"?: string
                  }
                  Update: {
                    "created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"is_read"?: boolean,"message"?: string,"metadata"?: Json | null,"recipient_id"?: string | null,"title"?: string,"type"?: string
                  }
                  Relationships: [

                  ]
                },"order_items": {
                  Row: {
                    "created_at": string,"id": string,"order_id": string,"product_id": string | null,"product_name": string,"quantity": number,"selected_variant": string | null,"store_id": string | null,"unit_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"order_id": string,"product_id"?: string | null,"product_name": string,"quantity": number,"selected_variant"?: string | null,"store_id"?: string | null,"unit_price": number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"order_id"?: string,"product_id"?: string | null,"product_name"?: string,"quantity"?: number,"selected_variant"?: string | null,"store_id"?: string | null,"unit_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_store_id_fkey"
      columns: ["store_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "city": string,"created_at": string,"currency": string,"customer_name": string,"customer_phone": string,"customer_user_id": string | null,"id": string,"notes": string | null,"order_number": string,"order_status": string,"payment_method": string,"payment_status": string,"shipping_address": string,"total_amount": number
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string,"created_at"?: string,"currency"?: string,"customer_name": string,"customer_phone": string,"customer_user_id"?: string | null,"id"?: string,"notes"?: string | null,"order_number": string,"order_status"?: string,"payment_method"?: string,"payment_status"?: string,"shipping_address": string,"total_amount": number
                  }
                  Update: {
                    "city"?: string,"created_at"?: string,"currency"?: string,"customer_name"?: string,"customer_phone"?: string,"customer_user_id"?: string | null,"id"?: string,"notes"?: string | null,"order_number"?: string,"order_status"?: string,"payment_method"?: string,"payment_status"?: string,"shipping_address"?: string,"total_amount"?: number
                  }
                  Relationships: [

                  ]
                },"plans": {
                  Row: {
                    "code": string,"created_at": string,"currency": string,"features": NonNullable<Json>,"id": string,"is_active": boolean,"limits": NonNullable<Json>,"name": string,"price_monthly": number,"price_yearly": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"currency"?: string,"features"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"limits"?: NonNullable<Json>,"name": string,"price_monthly"?: number,"price_yearly"?: number,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"currency"?: string,"features"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"limits"?: NonNullable<Json>,"name"?: string,"price_monthly"?: number,"price_yearly"?: number,"updated_at"?: string
                  }
                  Relationships: [

                  ]
                },"product_costs": {
                  Row: {
                    "cost_price": number | null,"product_id": string,"store_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cost_price"?: number | null,"product_id": string,"store_id": string,"updated_at"?: string
                  }
                  Update: {
                    "cost_price"?: number | null,"product_id"?: string,"store_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_costs_product_id_fkey"
      columns: ["product_id"]
isOneToOne: true
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_costs_store_id_fkey"
      columns: ["store_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id"]
    }
                  ]
                },"product_files": {
                  Row: {
                    "created_at": string,"file_name": string,"file_size": number | null,"id": string,"mime_type": string | null,"product_id": string,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"file_name": string,"file_size"?: number | null,"id"?: string,"mime_type"?: string | null,"product_id": string,"storage_path": string
                  }
                  Update: {
                    "created_at"?: string,"file_name"?: string,"file_size"?: number | null,"id"?: string,"mime_type"?: string | null,"product_id"?: string,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_files_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "created_at": string,"id": string,"product_id": string,"sort_order": number,"storage_bucket": string,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"product_id": string,"sort_order"?: number,"storage_bucket"?: string,"storage_path": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"product_id"?: string,"sort_order"?: number,"storage_bucket"?: string,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "brand": string | null,"category": string | null,"compare_price": number | null,"cover_image_url": string | null,"created_at": string,"currency": string,"description": string | null,"height": number | null,"id": string,"length": number | null,"name": string,"options": NonNullable<Json>,"price": number,"product_type": string,"sales_count": number,"sku": string | null,"slug": string,"status": string,"stock_quantity": number,"store_id": string | null,"track_inventory": boolean,"updated_at": string,"view_count": number,"weight": number | null,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "brand"?: string | null,"category"?: string | null,"compare_price"?: number | null,"cover_image_url"?: string | null,"created_at"?: string,"currency"?: string,"description"?: string | null,"height"?: number | null,"id"?: string,"length"?: number | null,"name": string,"options"?: NonNullable<Json>,"price"?: number,"product_type"?: string,"sales_count"?: number,"sku"?: string | null,"slug": string,"status"?: string,"stock_quantity"?: number,"store_id"?: string | null,"track_inventory"?: boolean,"updated_at"?: string,"view_count"?: number,"weight"?: number | null,"width"?: number | null
                  }
                  Update: {
                    "brand"?: string | null,"category"?: string | null,"compare_price"?: number | null,"cover_image_url"?: string | null,"created_at"?: string,"currency"?: string,"description"?: string | null,"height"?: number | null,"id"?: string,"length"?: number | null,"name"?: string,"options"?: NonNullable<Json>,"price"?: number,"product_type"?: string,"sales_count"?: number,"sku"?: string | null,"slug"?: string,"status"?: string,"stock_quantity"?: number,"store_id"?: string | null,"track_inventory"?: boolean,"updated_at"?: string,"view_count"?: number,"weight"?: number | null,"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_store_id_fkey"
      columns: ["store_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"bio": string | null,"created_at": string | null,"first_name": string | null,"id": string,"last_name": string | null,"phone": string | null,"phone_country_code": string | null,"store_name": string | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"bio"?: string | null,"created_at"?: string | null,"first_name"?: string | null,"id": string,"last_name"?: string | null,"phone"?: string | null,"phone_country_code"?: string | null,"store_name"?: string | null,"updated_at"?: string | null
                  }
                  Update: {
                    "avatar_url"?: string | null,"bio"?: string | null,"created_at"?: string | null,"first_name"?: string | null,"id"?: string,"last_name"?: string | null,"phone"?: string | null,"phone_country_code"?: string | null,"store_name"?: string | null,"updated_at"?: string | null
                  }
                  Relationships: [

                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"p256dh": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"p256dh": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"p256dh"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [

                  ]
                },"store_orders": {
                  Row: {
                    "created_at": string,"currency": string,"id": string,"order_id": string,"order_status": string,"store_id": string,"subtotal": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"id"?: string,"order_id": string,"order_status"?: string,"store_id": string,"subtotal"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"id"?: string,"order_id"?: string,"order_status"?: string,"store_id"?: string,"subtotal"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "store_orders_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "store_orders_store_id_fkey"
      columns: ["store_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id"]
    }
                  ]
                },"store_product_views": {
                  Row: {
                    "hour": string,"product_id": string,"store_id": string,"views": number
                  }
                  ComputedFields: never
                  Insert: {
                    "hour"?: string,"product_id": string,"store_id": string,"views"?: number
                  }
                  Update: {
                    "hour"?: string,"product_id"?: string,"store_id"?: string,"views"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "store_product_views_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "store_product_views_store_id_fkey"
      columns: ["store_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id"]
    }
                  ]
                },"store_settings": {
                  Row: {
                    "accent_color": string | null,"banner_url": string | null,"country": string,"country_code": string | null,"currency": string,"delivery_settings": NonNullable<Json>,"dial_code": string | null,"font_family": string | null,"id": string,"language": string,"payment_settings": NonNullable<Json>,"primary_color": string,"secondary_color": string,"social_links": NonNullable<Json>,"store_id": string,"template": string,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accent_color"?: string | null,"banner_url"?: string | null,"country"?: string,"country_code"?: string | null,"currency"?: string,"delivery_settings"?: NonNullable<Json>,"dial_code"?: string | null,"font_family"?: string | null,"id"?: string,"language"?: string,"payment_settings"?: NonNullable<Json>,"primary_color"?: string,"secondary_color"?: string,"social_links"?: NonNullable<Json>,"store_id": string,"template"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "accent_color"?: string | null,"banner_url"?: string | null,"country"?: string,"country_code"?: string | null,"currency"?: string,"delivery_settings"?: NonNullable<Json>,"dial_code"?: string | null,"font_family"?: string | null,"id"?: string,"language"?: string,"payment_settings"?: NonNullable<Json>,"primary_color"?: string,"secondary_color"?: string,"social_links"?: NonNullable<Json>,"store_id"?: string,"template"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "store_settings_store_id_fkey"
      columns: ["store_id"]
isOneToOne: true
      referencedRelation: "stores"
      referencedColumns: ["id"]
    }
                  ]
                },"store_template_assignments": {
                  Row: {
                    "customizations": NonNullable<Json>,"store_id": string,"template_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "customizations"?: NonNullable<Json>,"store_id": string,"template_id": string,"updated_at"?: string
                  }
                  Update: {
                    "customizations"?: NonNullable<Json>,"store_id"?: string,"template_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "store_template_assignments_store_id_fkey"
      columns: ["store_id"]
isOneToOne: true
      referencedRelation: "stores"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "store_template_assignments_template_id_fkey"
      columns: ["template_id"]
isOneToOne: false
      referencedRelation: "store_templates"
      referencedColumns: ["id"]
    }
                  ]
                },"store_templates": {
                  Row: {
                    "access_tier": string,"category": string,"code": string,"created_at": string,"description": string | null,"id": string,"is_published": boolean,"name": string,"preview_image_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "access_tier"?: string,"category": string,"code": string,"created_at"?: string,"description"?: string | null,"id"?: string,"is_published"?: boolean,"name": string,"preview_image_url"?: string | null
                  }
                  Update: {
                    "access_tier"?: string,"category"?: string,"code"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"is_published"?: boolean,"name"?: string,"preview_image_url"?: string | null
                  }
                  Relationships: [

                  ]
                },"stores": {
                  Row: {
                    "country": string,"created_at": string,"currency": string,"description": string | null,"id": string,"language": string,"logo_url": string | null,"name": string,"owner_id": string | null,"slug": string,"status": string,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "country"?: string,"created_at"?: string,"currency"?: string,"description"?: string | null,"id"?: string,"language"?: string,"logo_url"?: string | null,"name": string,"owner_id"?: string | null,"slug": string,"status"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "country"?: string,"created_at"?: string,"currency"?: string,"description"?: string | null,"id"?: string,"language"?: string,"logo_url"?: string | null,"name"?: string,"owner_id"?: string | null,"slug"?: string,"status"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [

                  ]
                },"subscription_events": {
                  Row: {
                    "amount": number | null,"created_at": string,"currency": string,"event_type": string,"id": string,"payload": Json | null,"provider": string | null,"provider_event_id": string | null,"status": string,"store_id": string | null,"subscription_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: number | null,"created_at"?: string,"currency"?: string,"event_type": string,"id"?: string,"payload"?: Json | null,"provider"?: string | null,"provider_event_id"?: string | null,"status"?: string,"store_id"?: string | null,"subscription_id"?: string | null
                  }
                  Update: {
                    "amount"?: number | null,"created_at"?: string,"currency"?: string,"event_type"?: string,"id"?: string,"payload"?: Json | null,"provider"?: string | null,"provider_event_id"?: string | null,"status"?: string,"store_id"?: string | null,"subscription_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscription_events_store_id_fkey"
      columns: ["store_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscription_events_subscription_id_fkey"
      columns: ["subscription_id"]
isOneToOne: false
      referencedRelation: "subscriptions"
      referencedColumns: ["id"]
    }
                  ]
                },"subscriptions": {
                  Row: {
                    "billing_interval": string,"cancel_at_period_end": boolean,"created_at": string,"current_period_end": string | null,"current_period_start": string | null,"id": string,"plan_id": string,"provider": string | null,"provider_customer_id": string | null,"provider_subscription_id": string | null,"status": string,"store_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "billing_interval": string,"cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end"?: string | null,"current_period_start"?: string | null,"id"?: string,"plan_id": string,"provider"?: string | null,"provider_customer_id"?: string | null,"provider_subscription_id"?: string | null,"status"?: string,"store_id": string,"updated_at"?: string
                  }
                  Update: {
                    "billing_interval"?: string,"cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end"?: string | null,"current_period_start"?: string | null,"id"?: string,"plan_id"?: string,"provider"?: string | null,"provider_customer_id"?: string | null,"provider_subscription_id"?: string | null,"status"?: string,"store_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_store_id_fkey"
      columns: ["store_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "public_product_sales": {
                  Row: {
                    "product_id": string | null,"quantity": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"vendor_orders": {
                  Row: {
                    "city": string,"customer_name": string,"customer_phone": string,"notes": string | null,"order_id": string,"order_number": string,"order_status": string,"payment_method": string,"payment_status": string,"shipping_address": string,"store_currency": string,"store_id": string,"store_order_created_at": string,"store_order_id": string,"store_total": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "store_orders_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "store_orders_store_id_fkey"
      columns: ["store_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "authenticated_mfa_requirement_met":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"create_multivendor_order":
{ Args: { "p_city"?: string,"p_customer_name": string,"p_customer_phone": string,"p_idempotency_key"?: string,"p_items": Json,"p_notes"?: string,"p_shipping_address": string }; Returns: string
                           },
"finance_overview":
{ Args: { "p_days"?: number,"p_store_id": string }; Returns: Json
                           },
"record_product_view":
{ Args: { "p_product_id": string }; Returns: undefined
                           },
"set_product_cost_price":
{ Args: { "p_cost_price": number | null,"p_product_id": string }; Returns: number | null
                           },
"has_store_feature":
{ Args: { "p_feature": string,"p_store_id": string }; Returns: boolean
                           },
"owns_store":
{ Args: { "p_store_id": string }; Returns: boolean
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
  "public": {
          Enums: {

          }
        }
} as const
