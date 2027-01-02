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
      abandoned_carts: {
        Row: {
          cart_items: NonNullable<Json>
          consented_at: string
          created_at: string
          customer_email: string
          customer_name: string | null
          customer_phone: string
          id: string
          last_reminder_at: string | null
          recovered_order_id: string | null
          recovery_token_hash: string
          status: string
          subtotal_kes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cart_items: NonNullable<Json>
          consented_at: string
          created_at?: string
          customer_email: string
          customer_name?: string | null
          customer_phone: string
          id?: string
          last_reminder_at?: string | null
          recovered_order_id?: string | null
          recovery_token_hash: string
          status?: string
          subtotal_kes: number
          updated_at?: string
        }
        Update: {
          cart_items?: NonNullable<Json>
          consented_at?: string
          created_at?: string
          customer_email?: string
          customer_name?: string | null
          customer_phone?: string
          id?: string
          last_reminder_at?: string | null
          recovered_order_id?: string | null
          recovery_token_hash?: string
          status?: string
          subtotal_kes?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "abandoned_carts_recovered_order_id_fkey"
            columns: ["recovered_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      checkout_email_verifications: {
        Row: {
          attempts: number
          code_hash: string
          created_at: string
          email: string
          expires_at: string
          phone: string
          session_hash: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          created_at?: string
          email: string
          expires_at: string
          phone: string
          session_hash: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          created_at?: string
          email?: string
          expires_at?: string
          phone?: string
          session_hash?: string
        }
        Relationships: []
      }
      checkout_email_verified_tokens: {
        Row: {
          consumed_at: string | null
          created_at: string
          email: string
          expires_at: string
          phone: string
          session_hash: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          phone: string
          session_hash: string
          token_hash: string
        }
        Update: {
          consumed_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          phone?: string
          session_hash?: string
          token_hash?: string
        }
        Relationships: []
      }
      customer_phone_verifications: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          phone: string
          sender_phone: string | null
          status: string
          user_id: string
          verification_code_hash: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          phone: string
          sender_phone?: string | null
          status?: string
          user_id: string
          verification_code_hash: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          phone?: string
          sender_phone?: string | null
          status?: string
          user_id?: string
          verification_code_hash?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      customer_preferences: {
        Row: {
          abandoned_cart_opt_in: boolean
          email: string
          id: string
          marketing_opt_in: boolean
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          abandoned_cart_opt_in?: boolean
          email: string
          id?: string
          marketing_opt_in?: boolean
          phone: string
          updated_at?: string
        }
        Update: {
          abandoned_cart_opt_in?: boolean
          email?: string
          id?: string
          marketing_opt_in?: boolean
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      customer_referrals: {
        Row: {
          attributed_at: string | null
          created_at: string
          id: string
          qualifying_order_id: string | null
          referral_code: string
          referred_email: string | null
          referred_phone: string | null
          referrer_email: string | null
          referrer_phone: string | null
          rewarded_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attributed_at?: string | null
          created_at?: string
          id?: string
          qualifying_order_id?: string | null
          referral_code: string
          referred_email?: string | null
          referred_phone?: string | null
          referrer_email?: string | null
          referrer_phone?: string | null
          rewarded_at?: string | null
          status?: string
        }
        Update: {
          attributed_at?: string | null
          created_at?: string
          id?: string
          qualifying_order_id?: string | null
          referral_code?: string
          referred_email?: string | null
          referred_phone?: string | null
          referrer_email?: string | null
          referrer_phone?: string | null
          rewarded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_referrals_qualifying_order_id_fkey"
            columns: ["qualifying_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_whatsapp_consents: {
        Row: {
          consented_at: string | null
          email: string
          opted_in: boolean
          phone: string | null
          revoked_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consented_at?: string | null
          email: string
          opted_in?: boolean
          phone?: string | null
          revoked_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          consented_at?: string | null
          email?: string
          opted_in?: boolean
          phone?: string | null
          revoked_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      delivery_geocode_cache: {
        Row: {
          cached_at: string
          key_hash: string
          latitude: number
          longitude: number
        }
        ComputedFields: never
        Insert: {
          cached_at?: string
          key_hash: string
          latitude: number
          longitude: number
        }
        Update: {
          cached_at?: string
          key_hash?: string
          latitude?: number
          longitude?: number
        }
        Relationships: []
      }
      delivery_quote_cache: {
        Row: {
          cached_at: string
          delivery_fee_kes: number
          distance_km: number
          key_hash: string
        }
        ComputedFields: never
        Insert: {
          cached_at?: string
          delivery_fee_kes: number
          distance_km: number
          key_hash: string
        }
        Update: {
          cached_at?: string
          delivery_fee_kes?: number
          distance_km?: number
          key_hash?: string
        }
        Relationships: []
      }
      enquiries: {
        Row: {
          age_guardian_confirmed_at: string | null
          attachments: NonNullable<Json>
          collection_reminder_48h_sent_at: string | null
          collection_reminder_sent_at: string | null
          company_name: string | null
          created_at: string
          deposit_kes: number
          email: string | null
          etims_requested: boolean
          id: string
          kind: string
          kra_pin: string | null
          message: string
          name: string
          phone: string
          print_reference: string | null
          print_status: string | null
          print_updated_at: string | null
          quote_kes: number | null
          ready_for_collection_at: string | null
          service: string | null
          status: string
          tracking_token_hash: string | null
        }
        ComputedFields: never
        Insert: {
          age_guardian_confirmed_at?: string | null
          attachments?: NonNullable<Json>
          collection_reminder_48h_sent_at?: string | null
          collection_reminder_sent_at?: string | null
          company_name?: string | null
          created_at?: string
          deposit_kes?: number
          email?: string | null
          etims_requested?: boolean
          id?: string
          kind?: string
          kra_pin?: string | null
          message: string
          name: string
          phone: string
          print_reference?: string | null
          print_status?: string | null
          print_updated_at?: string | null
          quote_kes?: number | null
          ready_for_collection_at?: string | null
          service?: string | null
          status?: string
          tracking_token_hash?: string | null
        }
        Update: {
          age_guardian_confirmed_at?: string | null
          attachments?: NonNullable<Json>
          collection_reminder_48h_sent_at?: string | null
          collection_reminder_sent_at?: string | null
          company_name?: string | null
          created_at?: string
          deposit_kes?: number
          email?: string | null
          etims_requested?: boolean
          id?: string
          kind?: string
          kra_pin?: string | null
          message?: string
          name?: string
          phone?: string
          print_reference?: string | null
          print_status?: string | null
          print_updated_at?: string | null
          quote_kes?: number | null
          ready_for_collection_at?: string | null
          service?: string | null
          status?: string
          tracking_token_hash?: string | null
        }
        Relationships: []
      }
      loyalty_points_ledger: {
        Row: {
          created_at: string
          customer_email: string | null
          customer_phone: string | null
          id: string
          order_id: string | null
          points: number
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_email?: string | null
          customer_phone?: string | null
          id?: string
          order_id?: string | null
          points: number
          reason: string
        }
        Update: {
          created_at?: string
          customer_email?: string | null
          customer_phone?: string | null
          id?: string
          order_id?: string | null
          points?: number
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_points_ledger_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      mpesa_payments: {
        Row: {
          amount_kes: number
          callback_payload: Json | null
          checkout_request_id: string | null
          created_at: string
          id: string
          merchant_request_id: string | null
          mpesa_receipt_number: string | null
          order_id: string
          phone_number: string
          result_code: number | null
          result_description: string | null
          status: string
          transaction_date: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_kes: number
          callback_payload?: Json | null
          checkout_request_id?: string | null
          created_at?: string
          id?: string
          merchant_request_id?: string | null
          mpesa_receipt_number?: string | null
          order_id: string
          phone_number: string
          result_code?: number | null
          result_description?: string | null
          status?: string
          transaction_date?: string | null
          updated_at?: string
        }
        Update: {
          amount_kes?: number
          callback_payload?: Json | null
          checkout_request_id?: string | null
          created_at?: string
          id?: string
          merchant_request_id?: string | null
          mpesa_receipt_number?: string | null
          order_id?: string
          phone_number?: string
          result_code?: number | null
          result_description?: string | null
          status?: string
          transaction_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mpesa_payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          age_guardian_confirmed_at: string | null
          amount_kes: number
          attachments: NonNullable<Json>
          billing_address: string | null
          billing_contact_person: string | null
          billing_email: string | null
          cancellation_reason: string | null
          collection_reminder_48h_sent_at: string | null
          collection_reminder_sent_at: string | null
          company_name: string | null
          completed_at: string | null
          created_at: string
          customer_email: string | null
          customer_name: string
          customer_phone: string | null
          delivery_address: string | null
          delivery_distance_km: number | null
          delivery_fee_kes: number
          delivery_fee_waived: boolean
          delivery_method: string | null
          delivery_zone: string | null
          discount_kes: number
          etims_requested: boolean
          fulfilment_method: string
          id: string
          items: NonNullable<Json>
          kra_pin: string | null
          loyalty_discount_kes: number | null
          online_printing_discount_kes: number
          paid_at: string | null
          parcel_destination: string | null
          parcel_service: string | null
          payment_method: string | null
          payment_reference: string | null
          payment_retry_count: number
          payment_retry_last_at: string | null
          payment_retry_token_hash: string | null
          ready_for_collection_at: string | null
          refund_reference: string | null
          refund_status: string | null
          refunded_at: string | null
          status: string
          welcome_discount_kes: number | null
        }
        ComputedFields: never
        Insert: {
          age_guardian_confirmed_at?: string | null
          amount_kes: number
          attachments?: NonNullable<Json>
          billing_address?: string | null
          billing_contact_person?: string | null
          billing_email?: string | null
          cancellation_reason?: string | null
          collection_reminder_48h_sent_at?: string | null
          collection_reminder_sent_at?: string | null
          company_name?: string | null
          completed_at?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name: string
          customer_phone?: string | null
          delivery_address?: string | null
          delivery_distance_km?: number | null
          delivery_fee_kes?: number
          delivery_fee_waived?: boolean
          delivery_method?: string | null
          delivery_zone?: string | null
          discount_kes?: number
          etims_requested?: boolean
          fulfilment_method?: string
          id?: string
          items: NonNullable<Json>
          kra_pin?: string | null
          loyalty_discount_kes?: number | null
          online_printing_discount_kes?: number
          paid_at?: string | null
          parcel_destination?: string | null
          parcel_service?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_retry_count?: number
          payment_retry_last_at?: string | null
          payment_retry_token_hash?: string | null
          ready_for_collection_at?: string | null
          refund_reference?: string | null
          refund_status?: string | null
          refunded_at?: string | null
          status?: string
          welcome_discount_kes?: number | null
        }
        Update: {
          age_guardian_confirmed_at?: string | null
          amount_kes?: number
          attachments?: NonNullable<Json>
          billing_address?: string | null
          billing_contact_person?: string | null
          billing_email?: string | null
          cancellation_reason?: string | null
          collection_reminder_48h_sent_at?: string | null
          collection_reminder_sent_at?: string | null
          company_name?: string | null
          completed_at?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string | null
          delivery_address?: string | null
          delivery_distance_km?: number | null
          delivery_fee_kes?: number
          delivery_fee_waived?: boolean
          delivery_method?: string | null
          delivery_zone?: string | null
          discount_kes?: number
          etims_requested?: boolean
          fulfilment_method?: string
          id?: string
          items?: NonNullable<Json>
          kra_pin?: string | null
          loyalty_discount_kes?: number | null
          online_printing_discount_kes?: number
          paid_at?: string | null
          parcel_destination?: string | null
          parcel_service?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_retry_count?: number
          payment_retry_last_at?: string | null
          payment_retry_token_hash?: string | null
          ready_for_collection_at?: string | null
          refund_reference?: string | null
          refund_status?: string | null
          refunded_at?: string | null
          status?: string
          welcome_discount_kes?: number | null
        }
        Relationships: []
      }
      privacy_request_actions: {
        Row: {
          action_type: string
          actor_user_id: string
          affected_counts: NonNullable<Json>
          created_at: string
          id: string
          request_id: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          actor_user_id: string
          affected_counts?: NonNullable<Json>
          created_at?: string
          id?: string
          request_id: string
        }
        Update: {
          action_type?: string
          actor_user_id?: string
          affected_counts?: NonNullable<Json>
          created_at?: string
          id?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "privacy_request_actions_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "privacy_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      privacy_requests: {
        Row: {
          admin_notes: string | null
          completed_at: string | null
          created_at: string
          details: string
          email: string
          export_generated_at: string | null
          export_storage_path: string | null
          id: string
          request_type: string
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          completed_at?: string | null
          created_at?: string
          details: string
          email: string
          export_generated_at?: string | null
          export_storage_path?: string | null
          id?: string
          request_type: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          completed_at?: string | null
          created_at?: string
          details?: string
          email?: string
          export_generated_at?: string | null
          export_storage_path?: string | null
          id?: string
          request_type?: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      product_bundles: {
        Row: {
          active: boolean
          bundle_price: number
          created_at: string
          description: string | null
          ends_at: string | null
          id: string
          product_ids: string[]
          starts_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          bundle_price: number
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          product_ids: string[]
          starts_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          bundle_price?: number
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          product_ids?: string[]
          starts_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      product_reviews: {
        Row: {
          age_guardian_confirmed_at: string | null
          created_at: string
          customer_email: string
          customer_name: string
          customer_phone: string | null
          id: string
          order_id: string | null
          product_id: string
          rating: number
          review_text: string
          status: string
          verified_purchase: boolean
        }
        ComputedFields: never
        Insert: {
          age_guardian_confirmed_at?: string | null
          created_at?: string
          customer_email: string
          customer_name: string
          customer_phone?: string | null
          id?: string
          order_id?: string | null
          product_id: string
          rating: number
          review_text: string
          status?: string
          verified_purchase?: boolean
        }
        Update: {
          age_guardian_confirmed_at?: string | null
          created_at?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string | null
          id?: string
          order_id?: string | null
          product_id?: string
          rating?: number
          review_text?: string
          status?: string
          verified_purchase?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          available_colours: string[]
          category: string
          colour_images: NonNullable<Json>
          compatible_models: string[]
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          in_stock: boolean
          model_colours: NonNullable<Json>
          name: string
          price: number | null
          updated_at: string
          variant_images: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          available_colours?: string[]
          category?: string
          colour_images?: NonNullable<Json>
          compatible_models?: string[]
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          in_stock?: boolean
          model_colours?: NonNullable<Json>
          name: string
          price?: number | null
          updated_at?: string
          variant_images?: NonNullable<Json>
        }
        Update: {
          active?: boolean
          available_colours?: string[]
          category?: string
          colour_images?: NonNullable<Json>
          compatible_models?: string[]
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          in_stock?: boolean
          model_colours?: NonNullable<Json>
          name?: string
          price?: number | null
          updated_at?: string
          variant_images?: NonNullable<Json>
        }
        Relationships: []
      }
      public_rate_limits: {
        Row: {
          key_hash: string
          request_count: number
          scope: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          key_hash: string
          request_count?: number
          scope: string
          window_started_at: string
        }
        Update: {
          key_hash?: string
          request_count?: number
          scope?: string
          window_started_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      walk_in_payment_allocations: {
        Row: {
          amount_kes: number
          created_at: string
          id: string
          mpesa_payment_id: string | null
          order_id: string
          payment_method: string
          payment_reference: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_kes: number
          created_at?: string
          id?: string
          mpesa_payment_id?: string | null
          order_id: string
          payment_method: string
          payment_reference?: string | null
          status: string
          updated_at?: string
        }
        Update: {
          amount_kes?: number
          created_at?: string
          id?: string
          mpesa_payment_id?: string | null
          order_id?: string
          payment_method?: string
          payment_reference?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "walk_in_payment_allocations_mpesa_payment_id_fkey"
            columns: ["mpesa_payment_id"]
            isOneToOne: false
            referencedRelation: "mpesa_payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "walk_in_payment_allocations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      welcome_offer_signups: {
        Row: {
          age_guardian_confirmed_at: string | null
          created_at: string
          email: string
          first_name: string
          id: string
          phone: string | null
          source: string
          whatsapp_marketing_opt_in: boolean
        }
        ComputedFields: never
        Insert: {
          age_guardian_confirmed_at?: string | null
          created_at?: string
          email: string
          first_name: string
          id?: string
          phone?: string | null
          source?: string
          whatsapp_marketing_opt_in?: boolean
        }
        Update: {
          age_guardian_confirmed_at?: string | null
          created_at?: string
          email?: string
          first_name?: string
          id?: string
          phone?: string | null
          source?: string
          whatsapp_marketing_opt_in?: boolean
        }
        Relationships: []
      }
      wrapped_themes: {
        Row: {
          status: string
          theme: NonNullable<Json>
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          status?: string
          theme: NonNullable<Json>
          updated_at?: string
          year: number
        }
        Update: {
          status?: string
          theme?: NonNullable<Json>
          updated_at?: string
          year?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      confirm_mpesa_order_payment: {
        Args: {
          p_order_id: string
          p_payment_id: string
          p_receipt?: string
          p_result_code?: number
          p_result_description?: string
          p_transaction_date?: string
        }
        Returns: boolean
      }
      confirm_walk_in_split_payment: {
        Args: {
          p_order_id: string
          p_payment_id: string
          p_receipt: string
          p_result_code: number
          p_result_description: string
          p_transaction_date: string
        }
        Returns: boolean
      }
      consume_public_rate_limit: {
        Args: {
          p_key_hash: string
          p_limit: number
          p_scope: string
          p_window_seconds: number
        }
        Returns: boolean
      }
      eligible_order_reward_subtotal: {
        Args: { p_items: Json }
        Returns: number
      }
      eligible_shop_product_subtotal: {
        Args: { p_items: Json }
        Returns: number
      }
      execute_privacy_request_anonymisation: {
        Args: {
          p_actor_user_id: string
          p_confirmation: string
          p_request_id: string
          p_verified_email: string
          p_verified_phone: string
        }
        Returns: Json
      }
      get_frequently_bought_together: {
        Args: { p_limit?: number; p_product_id: string }
        Returns: {
          product_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      lookup_guest_order: {
        Args: {
          p_identifier: string
          p_kind: string
          p_reference: string
        }
        Returns: string | null
      }
      increment_checkout_email_attempt: {
        Args: { p_code_hash: string; p_email: string; p_session_hash: string }
        Returns: number
      }
      normalize_kenyan_loyalty_phone: {
        Args: { p_phone: string }
        Returns: string
      }
      redeem_shop_loyalty_points: {
        Args: {
          p_customer_email: string
          p_customer_phone?: string
          p_max_discount_kes: number
          p_order_id: string
          p_requested_points: number
        }
        Returns: number
      }
      reserve_checkout_email_verification: {
        Args: {
          p_code_hash: string
          p_email: string
          p_expires_at: string
          p_phone: string
          p_session_hash: string
        }
        Returns: boolean
      }
      record_walk_in_manual_payment: {
        Args: {
          p_order_id: string
          p_payment_method: string
          p_payment_reference?: string | null
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
