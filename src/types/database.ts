export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      addresses: {
        Row: {
          account_id: string;
          city: string;
          country: string;
          created_at: string;
          id: string;
          is_default: boolean;
          label: string | null;
          line1: string;
          line2: string | null;
          phone: string | null;
          postal_code: string | null;
          recipient_name: string;
          region: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          city: string;
          country: string;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          label?: string | null;
          line1: string;
          line2?: string | null;
          phone?: string | null;
          postal_code?: string | null;
          recipient_name: string;
          region?: string | null;
          updated_at?: string;
        };
        Update: {
          account_id?: string;
          city?: string;
          country?: string;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          label?: string | null;
          line1?: string;
          line2?: string | null;
          phone?: string | null;
          postal_code?: string | null;
          recipient_name?: string;
          region?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "addresses_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "customer_accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      artwork_approvals: {
        Row: {
          artwork_version_id: string;
          comment: string | null;
          created_at: string;
          decided_by: string;
          decision: Database["public"]["Enums"]["approval_decision"];
          id: string;
          on_behalf_of_customer: boolean;
          order_item_id: string;
        };
        ComputedFields: never;
        Insert: {
          artwork_version_id: string;
          comment?: string | null;
          created_at?: string;
          decided_by: string;
          decision: Database["public"]["Enums"]["approval_decision"];
          id?: string;
          on_behalf_of_customer?: boolean;
          order_item_id: string;
        };
        Update: {
          artwork_version_id?: string;
          comment?: string | null;
          created_at?: string;
          decided_by?: string;
          decision?: Database["public"]["Enums"]["approval_decision"];
          id?: string;
          on_behalf_of_customer?: boolean;
          order_item_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artwork_approvals_artwork_version_id_fkey";
            columns: ["artwork_version_id"];
            isOneToOne: false;
            referencedRelation: "artwork_versions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artwork_approvals_order_item_id_fkey";
            columns: ["order_item_id"];
            isOneToOne: false;
            referencedRelation: "order_items";
            referencedColumns: ["id"];
          },
        ];
      };
      artwork_versions: {
        Row: {
          artwork_id: string;
          checksum_sha256: string | null;
          created_at: string;
          derived_from_version_id: string | null;
          file_name: string;
          id: string;
          kind: Database["public"]["Enums"]["artwork_version_kind"];
          mime_type: string | null;
          note: string | null;
          size_bytes: number | null;
          storage_bucket: string;
          storage_path: string;
          uploaded_by: string | null;
          version_no: number;
        };
        ComputedFields: never;
        Insert: {
          artwork_id: string;
          checksum_sha256?: string | null;
          created_at?: string;
          derived_from_version_id?: string | null;
          file_name: string;
          id?: string;
          kind: Database["public"]["Enums"]["artwork_version_kind"];
          mime_type?: string | null;
          note?: string | null;
          size_bytes?: number | null;
          storage_bucket?: string;
          storage_path: string;
          uploaded_by?: string | null;
          version_no: number;
        };
        Update: {
          artwork_id?: string;
          checksum_sha256?: string | null;
          created_at?: string;
          derived_from_version_id?: string | null;
          file_name?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["artwork_version_kind"];
          mime_type?: string | null;
          note?: string | null;
          size_bytes?: number | null;
          storage_bucket?: string;
          storage_path?: string;
          uploaded_by?: string | null;
          version_no?: number;
        };
        Relationships: [
          {
            foreignKeyName: "artwork_versions_artwork_id_fkey";
            columns: ["artwork_id"];
            isOneToOne: false;
            referencedRelation: "artworks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artwork_versions_derived_from_version_id_fkey";
            columns: ["derived_from_version_id"];
            isOneToOne: false;
            referencedRelation: "artwork_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      artworks: {
        Row: {
          account_id: string;
          created_at: string;
          created_by: string | null;
          enquiry_id: string | null;
          id: string;
          order_item_id: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          created_at?: string;
          created_by?: string | null;
          enquiry_id?: string | null;
          id?: string;
          order_item_id?: string | null;
          title: string;
        };
        Update: {
          account_id?: string;
          created_at?: string;
          created_by?: string | null;
          enquiry_id?: string | null;
          id?: string;
          order_item_id?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artworks_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "customer_accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artworks_enquiry_id_fkey";
            columns: ["enquiry_id"];
            isOneToOne: false;
            referencedRelation: "enquiries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artworks_order_item_fk";
            columns: ["order_item_id"];
            isOneToOne: true;
            referencedRelation: "order_items";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          id: number;
          new_data: Json | null;
          old_data: Json | null;
          record_pk: string;
          table_name: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          id?: never;
          new_data?: Json | null;
          old_data?: Json | null;
          record_pk: string;
          table_name: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          id?: never;
          new_data?: Json | null;
          old_data?: Json | null;
          record_pk?: string;
          table_name?: string;
        };
        Relationships: [];
      };
      customer_accounts: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type"];
          billing_email: string | null;
          created_at: string;
          created_by: string | null;
          credit_terms_approved: boolean;
          display_name: string;
          id: string;
          is_active: boolean;
          legal_name: string | null;
          phone: string | null;
          tax_registration_no: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_type: Database["public"]["Enums"]["account_type"];
          billing_email?: string | null;
          created_at?: string;
          created_by?: string | null;
          credit_terms_approved?: boolean;
          display_name: string;
          id?: string;
          is_active?: boolean;
          legal_name?: string | null;
          phone?: string | null;
          tax_registration_no?: string | null;
          updated_at?: string;
        };
        Update: {
          account_type?: Database["public"]["Enums"]["account_type"];
          billing_email?: string | null;
          created_at?: string;
          created_by?: string | null;
          credit_terms_approved?: boolean;
          display_name?: string;
          id?: string;
          is_active?: boolean;
          legal_name?: string | null;
          phone?: string | null;
          tax_registration_no?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      customer_members: {
        Row: {
          account_id: string;
          created_at: string;
          role: Database["public"]["Enums"]["member_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          created_at?: string;
          role?: Database["public"]["Enums"]["member_role"];
          user_id: string;
        };
        Update: {
          account_id?: string;
          created_at?: string;
          role?: Database["public"]["Enums"]["member_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "customer_members_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "customer_accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      document_counters: {
        Row: {
          last_value: number;
          prefix: string;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          last_value?: number;
          prefix: string;
          year: number;
        };
        Update: {
          last_value?: number;
          prefix?: string;
          year?: number;
        };
        Relationships: [];
      };
      enquiries: {
        Row: {
          account_id: string;
          closed_reason: string | null;
          created_at: string;
          customer_notes: string | null;
          delivery_address_id: string | null;
          enquiry_number: string;
          enquiry_type: Database["public"]["Enums"]["enquiry_type"];
          form_snapshot: Json | null;
          id: string;
          product_id: string | null;
          reorder_of_order_id: string | null;
          required_by: string | null;
          specifications: NonNullable<Json>;
          status: Database["public"]["Enums"]["enquiry_status"];
          submitted_by: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          closed_reason?: string | null;
          created_at?: string;
          customer_notes?: string | null;
          delivery_address_id?: string | null;
          enquiry_number: string;
          enquiry_type: Database["public"]["Enums"]["enquiry_type"];
          form_snapshot?: Json | null;
          id?: string;
          product_id?: string | null;
          reorder_of_order_id?: string | null;
          required_by?: string | null;
          specifications?: NonNullable<Json>;
          status?: Database["public"]["Enums"]["enquiry_status"];
          submitted_by?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          account_id?: string;
          closed_reason?: string | null;
          created_at?: string;
          customer_notes?: string | null;
          delivery_address_id?: string | null;
          enquiry_number?: string;
          enquiry_type?: Database["public"]["Enums"]["enquiry_type"];
          form_snapshot?: Json | null;
          id?: string;
          product_id?: string | null;
          reorder_of_order_id?: string | null;
          required_by?: string | null;
          specifications?: NonNullable<Json>;
          status?: Database["public"]["Enums"]["enquiry_status"];
          submitted_by?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "enquiries_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "customer_accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enquiries_delivery_address_id_fkey";
            columns: ["delivery_address_id"];
            isOneToOne: false;
            referencedRelation: "addresses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enquiries_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enquiries_reorder_of_order_fk";
            columns: ["reorder_of_order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      internal_notes: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          entity_id: string;
          entity_type: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string;
          body: string;
          created_at?: string;
          entity_id: string;
          entity_type: string;
          id?: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string;
          entity_id?: string;
          entity_type?: string;
          id?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          body: string | null;
          created_at: string;
          id: string;
          kind: string;
          link_path: string | null;
          read_at: string | null;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          id?: string;
          kind: string;
          link_path?: string | null;
          read_at?: string | null;
          title: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          link_path?: string | null;
          read_at?: string | null;
          title?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      order_events: {
        Row: {
          actor_id: string | null;
          created_at: string;
          event_type: Database["public"]["Enums"]["order_event_type"];
          from_status: Database["public"]["Enums"]["order_status"] | null;
          id: number;
          message: string | null;
          order_id: string;
          to_status: Database["public"]["Enums"]["order_status"] | null;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          created_at?: string;
          event_type: Database["public"]["Enums"]["order_event_type"];
          from_status?: Database["public"]["Enums"]["order_status"] | null;
          id?: never;
          message?: string | null;
          order_id: string;
          to_status?: Database["public"]["Enums"]["order_status"] | null;
        };
        Update: {
          actor_id?: string | null;
          created_at?: string;
          event_type?: Database["public"]["Enums"]["order_event_type"];
          from_status?: Database["public"]["Enums"]["order_status"] | null;
          id?: never;
          message?: string | null;
          order_id?: string;
          to_status?: Database["public"]["Enums"]["order_status"] | null;
        };
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      order_items: {
        Row: {
          approved_artwork_version_id: string | null;
          created_at: string;
          description: string;
          id: string;
          line_no: number;
          line_total: number | null;
          order_id: string;
          product_id: string | null;
          quantity: number;
          quotation_item_id: string;
          requires_artwork: boolean;
          specifications: NonNullable<Json>;
          unit: string;
          unit_price: number;
        };
        ComputedFields: never;
        Insert: {
          approved_artwork_version_id?: string | null;
          created_at?: string;
          description: string;
          id?: string;
          line_no: number;
          line_total?: never;
          order_id: string;
          product_id?: string | null;
          quantity: number;
          quotation_item_id: string;
          requires_artwork: boolean;
          specifications?: NonNullable<Json>;
          unit: string;
          unit_price: number;
        };
        Update: {
          approved_artwork_version_id?: string | null;
          created_at?: string;
          description?: string;
          id?: string;
          line_no?: number;
          line_total?: never;
          order_id?: string;
          product_id?: string | null;
          quantity?: number;
          quotation_item_id?: string;
          requires_artwork?: boolean;
          specifications?: NonNullable<Json>;
          unit?: string;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_approved_artwork_version_id_fkey";
            columns: ["approved_artwork_version_id"];
            isOneToOne: false;
            referencedRelation: "artwork_versions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_quotation_item_id_fkey";
            columns: ["quotation_item_id"];
            isOneToOne: false;
            referencedRelation: "quotation_items";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          account_id: string;
          artwork_approved_at: string | null;
          created_at: string;
          currency: string;
          customer_po_reference: string | null;
          delivery_address: Json | null;
          deposit_required_amount: number;
          discount_amount: number;
          estimated_dispatch_date: string | null;
          id: string;
          order_number: string;
          payment_authorization_basis:
            Database["public"]["Enums"]["payment_authorization_basis"] | null;
          payment_authorized_at: string | null;
          payment_authorized_by: string | null;
          placed_by: string | null;
          quotation_id: string;
          status: Database["public"]["Enums"]["order_status"];
          status_before_hold: Database["public"]["Enums"]["order_status"] | null;
          subtotal: number;
          tax_amount: number;
          total: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          artwork_approved_at?: string | null;
          created_at?: string;
          currency: string;
          customer_po_reference?: string | null;
          delivery_address?: Json | null;
          deposit_required_amount: number;
          discount_amount: number;
          estimated_dispatch_date?: string | null;
          id?: string;
          order_number: string;
          payment_authorization_basis?:
            Database["public"]["Enums"]["payment_authorization_basis"] | null;
          payment_authorized_at?: string | null;
          payment_authorized_by?: string | null;
          placed_by?: string | null;
          quotation_id: string;
          status?: Database["public"]["Enums"]["order_status"];
          status_before_hold?: Database["public"]["Enums"]["order_status"] | null;
          subtotal: number;
          tax_amount: number;
          total: number;
          updated_at?: string;
        };
        Update: {
          account_id?: string;
          artwork_approved_at?: string | null;
          created_at?: string;
          currency?: string;
          customer_po_reference?: string | null;
          delivery_address?: Json | null;
          deposit_required_amount?: number;
          discount_amount?: number;
          estimated_dispatch_date?: string | null;
          id?: string;
          order_number?: string;
          payment_authorization_basis?:
            Database["public"]["Enums"]["payment_authorization_basis"] | null;
          payment_authorized_at?: string | null;
          payment_authorized_by?: string | null;
          placed_by?: string | null;
          quotation_id?: string;
          status?: Database["public"]["Enums"]["order_status"];
          status_before_hold?: Database["public"]["Enums"]["order_status"] | null;
          subtotal?: number;
          tax_amount?: number;
          total?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "customer_accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_quotation_id_fkey";
            columns: ["quotation_id"];
            isOneToOne: true;
            referencedRelation: "quotations";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_settings: {
        Row: {
          account_number: string | null;
          account_title: string | null;
          bank_name: string | null;
          iban: string | null;
          id: boolean;
          instructions: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_number?: string | null;
          account_title?: string | null;
          bank_name?: string | null;
          iban?: string | null;
          id?: boolean;
          instructions?: string | null;
          updated_at?: string;
        };
        Update: {
          account_number?: string | null;
          account_title?: string | null;
          bank_name?: string | null;
          iban?: string | null;
          id?: boolean;
          instructions?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          account_id: string;
          amount: number;
          created_at: string;
          currency: string;
          customer_note: string | null;
          id: string;
          method: Database["public"]["Enums"]["payment_method"];
          order_id: string;
          paid_on: string | null;
          proof_storage_path: string | null;
          recorded_by: string | null;
          reference: string | null;
          rejection_reason: string | null;
          status: Database["public"]["Enums"]["payment_status"];
          updated_at: string;
          verified_at: string | null;
          verified_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          amount: number;
          created_at?: string;
          currency: string;
          customer_note?: string | null;
          id?: string;
          method: Database["public"]["Enums"]["payment_method"];
          order_id: string;
          paid_on?: string | null;
          proof_storage_path?: string | null;
          recorded_by?: string | null;
          reference?: string | null;
          rejection_reason?: string | null;
          status?: Database["public"]["Enums"]["payment_status"];
          updated_at?: string;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Update: {
          account_id?: string;
          amount?: number;
          created_at?: string;
          currency?: string;
          customer_note?: string | null;
          id?: string;
          method?: Database["public"]["Enums"]["payment_method"];
          order_id?: string;
          paid_on?: string | null;
          proof_storage_path?: string | null;
          recorded_by?: string | null;
          reference?: string | null;
          rejection_reason?: string | null;
          status?: Database["public"]["Enums"]["payment_status"];
          updated_at?: string;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payments_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "customer_accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      production_jobs: {
        Row: {
          artwork_version_id: string | null;
          assigned_to: string | null;
          completed_at: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          instructions: string | null;
          job_number: string;
          order_id: string;
          order_item_id: string;
          partner_id: string | null;
          planned_due: string | null;
          planned_start: string | null;
          quantity: number | null;
          route: Database["public"]["Enums"]["production_route"];
          started_at: string | null;
          status: Database["public"]["Enums"]["job_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          artwork_version_id?: string | null;
          assigned_to?: string | null;
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          instructions?: string | null;
          job_number: string;
          order_id: string;
          order_item_id: string;
          partner_id?: string | null;
          planned_due?: string | null;
          planned_start?: string | null;
          quantity?: number | null;
          route?: Database["public"]["Enums"]["production_route"];
          started_at?: string | null;
          status?: Database["public"]["Enums"]["job_status"];
          updated_at?: string;
        };
        Update: {
          artwork_version_id?: string | null;
          assigned_to?: string | null;
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          instructions?: string | null;
          job_number?: string;
          order_id?: string;
          order_item_id?: string;
          partner_id?: string | null;
          planned_due?: string | null;
          planned_start?: string | null;
          quantity?: number | null;
          route?: Database["public"]["Enums"]["production_route"];
          started_at?: string | null;
          status?: Database["public"]["Enums"]["job_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "production_jobs_artwork_version_id_fkey";
            columns: ["artwork_version_id"];
            isOneToOne: false;
            referencedRelation: "artwork_versions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "production_jobs_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "production_jobs_order_item_id_fkey";
            columns: ["order_item_id"];
            isOneToOne: false;
            referencedRelation: "order_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "production_jobs_partner_id_fkey";
            columns: ["partner_id"];
            isOneToOne: false;
            referencedRelation: "production_partners";
            referencedColumns: ["id"];
          },
        ];
      };
      production_partners: {
        Row: {
          capabilities_note: string | null;
          contact_name: string | null;
          created_at: string;
          email: string | null;
          id: string;
          is_active: boolean;
          name: string;
          phone: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          capabilities_note?: string | null;
          contact_name?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          capabilities_note?: string | null;
          contact_name?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          category_id: string;
          created_at: string;
          description: string | null;
          enquiry_form: NonNullable<Json>;
          id: string;
          image_paths: string[];
          is_active: boolean;
          name: string;
          requires_artwork: boolean;
          slug: string;
          sort_order: number;
          summary: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          created_at?: string;
          description?: string | null;
          enquiry_form?: NonNullable<Json>;
          id?: string;
          image_paths?: string[];
          is_active?: boolean;
          name: string;
          requires_artwork?: boolean;
          slug: string;
          sort_order?: number;
          summary?: string | null;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          created_at?: string;
          description?: string | null;
          enquiry_form?: NonNullable<Json>;
          id?: string;
          image_paths?: string[];
          is_active?: boolean;
          name?: string;
          requires_artwork?: boolean;
          slug?: string;
          sort_order?: number;
          summary?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "service_categories";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string | null;
          full_name: string;
          id: string;
          phone: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id: string;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id?: string;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      quality_check_photos: {
        Row: {
          created_at: string;
          id: string;
          quality_check_id: string;
          storage_path: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          quality_check_id: string;
          storage_path: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          quality_check_id?: string;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "quality_check_photos_quality_check_id_fkey";
            columns: ["quality_check_id"];
            isOneToOne: false;
            referencedRelation: "quality_checks";
            referencedColumns: ["id"];
          },
        ];
      };
      quality_checks: {
        Row: {
          checklist: NonNullable<Json>;
          id: string;
          inspected_at: string;
          inspected_by: string | null;
          notes: string | null;
          production_job_id: string;
          quantity_inspected: number | null;
          quantity_rejected: number | null;
          result: Database["public"]["Enums"]["qc_result"];
          seq: number;
        };
        ComputedFields: never;
        Insert: {
          checklist?: NonNullable<Json>;
          id?: string;
          inspected_at?: string;
          inspected_by?: string | null;
          notes?: string | null;
          production_job_id: string;
          quantity_inspected?: number | null;
          quantity_rejected?: number | null;
          result: Database["public"]["Enums"]["qc_result"];
          seq?: never;
        };
        Update: {
          checklist?: NonNullable<Json>;
          id?: string;
          inspected_at?: string;
          inspected_by?: string | null;
          notes?: string | null;
          production_job_id?: string;
          quantity_inspected?: number | null;
          quantity_rejected?: number | null;
          result?: Database["public"]["Enums"]["qc_result"];
          seq?: never;
        };
        Relationships: [
          {
            foreignKeyName: "quality_checks_production_job_id_fkey";
            columns: ["production_job_id"];
            isOneToOne: false;
            referencedRelation: "production_jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      quotation_item_costs: {
        Row: {
          cost_breakdown: NonNullable<Json>;
          notes: string | null;
          partner_id: string | null;
          production_route: Database["public"]["Enums"]["production_route"];
          quotation_item_id: string;
          unit_cost: number | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          cost_breakdown?: NonNullable<Json>;
          notes?: string | null;
          partner_id?: string | null;
          production_route?: Database["public"]["Enums"]["production_route"];
          quotation_item_id: string;
          unit_cost?: number | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          cost_breakdown?: NonNullable<Json>;
          notes?: string | null;
          partner_id?: string | null;
          production_route?: Database["public"]["Enums"]["production_route"];
          quotation_item_id?: string;
          unit_cost?: number | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "quotation_item_costs_partner_id_fkey";
            columns: ["partner_id"];
            isOneToOne: false;
            referencedRelation: "production_partners";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quotation_item_costs_quotation_item_id_fkey";
            columns: ["quotation_item_id"];
            isOneToOne: true;
            referencedRelation: "quotation_items";
            referencedColumns: ["id"];
          },
        ];
      };
      quotation_items: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          line_no: number;
          line_total: number | null;
          product_id: string | null;
          quantity: number;
          quotation_id: string;
          requires_artwork: boolean;
          specifications: NonNullable<Json>;
          unit: string;
          unit_price: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description: string;
          id?: string;
          line_no: number;
          line_total?: never;
          product_id?: string | null;
          quantity: number;
          quotation_id: string;
          requires_artwork?: boolean;
          specifications?: NonNullable<Json>;
          unit?: string;
          unit_price: number;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          line_no?: number;
          line_total?: never;
          product_id?: string | null;
          quantity?: number;
          quotation_id?: string;
          requires_artwork?: boolean;
          specifications?: NonNullable<Json>;
          unit?: string;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "quotation_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quotation_items_quotation_id_fkey";
            columns: ["quotation_id"];
            isOneToOne: false;
            referencedRelation: "quotations";
            referencedColumns: ["id"];
          },
        ];
      };
      quotations: {
        Row: {
          account_id: string;
          created_at: string;
          created_by: string | null;
          currency: string;
          customer_notes: string | null;
          deposit_required_amount: number;
          discount_amount: number;
          enquiry_id: string | null;
          estimated_turnaround_note: string | null;
          id: string;
          issued_at: string | null;
          issued_by: string | null;
          quotation_number: string;
          responded_at: string | null;
          responded_by: string | null;
          response_note: string | null;
          revision: number;
          status: Database["public"]["Enums"]["quotation_status"];
          subtotal: number;
          supersedes_id: string | null;
          tax_amount: number;
          terms: string | null;
          total: number;
          updated_at: string;
          valid_until: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          created_at?: string;
          created_by?: string | null;
          currency: string;
          customer_notes?: string | null;
          deposit_required_amount?: number;
          discount_amount?: number;
          enquiry_id?: string | null;
          estimated_turnaround_note?: string | null;
          id?: string;
          issued_at?: string | null;
          issued_by?: string | null;
          quotation_number: string;
          responded_at?: string | null;
          responded_by?: string | null;
          response_note?: string | null;
          revision?: number;
          status?: Database["public"]["Enums"]["quotation_status"];
          subtotal?: number;
          supersedes_id?: string | null;
          tax_amount?: number;
          terms?: string | null;
          total?: number;
          updated_at?: string;
          valid_until?: string | null;
        };
        Update: {
          account_id?: string;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          customer_notes?: string | null;
          deposit_required_amount?: number;
          discount_amount?: number;
          enquiry_id?: string | null;
          estimated_turnaround_note?: string | null;
          id?: string;
          issued_at?: string | null;
          issued_by?: string | null;
          quotation_number?: string;
          responded_at?: string | null;
          responded_by?: string | null;
          response_note?: string | null;
          revision?: number;
          status?: Database["public"]["Enums"]["quotation_status"];
          subtotal?: number;
          supersedes_id?: string | null;
          tax_amount?: number;
          terms?: string | null;
          total?: number;
          updated_at?: string;
          valid_until?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "quotations_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "customer_accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quotations_enquiry_id_fkey";
            columns: ["enquiry_id"];
            isOneToOne: false;
            referencedRelation: "enquiries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quotations_supersedes_id_fkey";
            columns: ["supersedes_id"];
            isOneToOne: false;
            referencedRelation: "quotations";
            referencedColumns: ["id"];
          },
        ];
      };
      quote_requests: {
        Row: {
          category_id: string | null;
          city: string | null;
          company_name: string | null;
          contact_name: string;
          converted_enquiry_id: string | null;
          country_code: string;
          created_at: string;
          delivery_city: string | null;
          email: string | null;
          id: string;
          lead_source: string | null;
          notes: string | null;
          phone: string;
          product_id: string | null;
          quantity: number;
          request_number: string;
          request_type: string;
          required_by: string | null;
          specifications: NonNullable<Json>;
          status: Database["public"]["Enums"]["quote_request_status"];
          submitted_by: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category_id?: string | null;
          city?: string | null;
          company_name?: string | null;
          contact_name: string;
          converted_enquiry_id?: string | null;
          country_code?: string;
          created_at?: string;
          delivery_city?: string | null;
          email?: string | null;
          id?: string;
          lead_source?: string | null;
          notes?: string | null;
          phone: string;
          product_id?: string | null;
          quantity: number;
          request_number: string;
          request_type: string;
          required_by?: string | null;
          specifications?: NonNullable<Json>;
          status?: Database["public"]["Enums"]["quote_request_status"];
          submitted_by?: string | null;
          updated_at?: string;
        };
        Update: {
          category_id?: string | null;
          city?: string | null;
          company_name?: string | null;
          contact_name?: string;
          converted_enquiry_id?: string | null;
          country_code?: string;
          created_at?: string;
          delivery_city?: string | null;
          email?: string | null;
          id?: string;
          lead_source?: string | null;
          notes?: string | null;
          phone?: string;
          product_id?: string | null;
          quantity?: number;
          request_number?: string;
          request_type?: string;
          required_by?: string | null;
          specifications?: NonNullable<Json>;
          status?: Database["public"]["Enums"]["quote_request_status"];
          submitted_by?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "quote_requests_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "service_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quote_requests_converted_enquiry_id_fkey";
            columns: ["converted_enquiry_id"];
            isOneToOne: false;
            referencedRelation: "enquiries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quote_requests_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      service_categories: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean;
          name: string;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      shipments: {
        Row: {
          carrier_name: string | null;
          created_at: string;
          created_by: string | null;
          customer_note: string | null;
          delivered_at: string | null;
          dispatched_at: string | null;
          id: string;
          method: Database["public"]["Enums"]["delivery_method"];
          order_id: string;
          proof_storage_path: string | null;
          received_by_name: string | null;
          status: Database["public"]["Enums"]["shipment_status"];
          tracking_reference: string | null;
          tracking_url: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          carrier_name?: string | null;
          created_at?: string;
          created_by?: string | null;
          customer_note?: string | null;
          delivered_at?: string | null;
          dispatched_at?: string | null;
          id?: string;
          method: Database["public"]["Enums"]["delivery_method"];
          order_id: string;
          proof_storage_path?: string | null;
          received_by_name?: string | null;
          status?: Database["public"]["Enums"]["shipment_status"];
          tracking_reference?: string | null;
          tracking_url?: string | null;
          updated_at?: string;
        };
        Update: {
          carrier_name?: string | null;
          created_at?: string;
          created_by?: string | null;
          customer_note?: string | null;
          delivered_at?: string | null;
          dispatched_at?: string | null;
          id?: string;
          method?: Database["public"]["Enums"]["delivery_method"];
          order_id?: string;
          proof_storage_path?: string | null;
          received_by_name?: string | null;
          status?: Database["public"]["Enums"]["shipment_status"];
          tracking_reference?: string | null;
          tracking_url?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shipments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      site_settings: {
        Row: {
          address: string | null;
          business_hours: string | null;
          email: string | null;
          id: boolean;
          phone: string | null;
          updated_at: string;
          whatsapp: string | null;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          business_hours?: string | null;
          email?: string | null;
          id?: boolean;
          phone?: string | null;
          updated_at?: string;
          whatsapp?: string | null;
        };
        Update: {
          address?: string | null;
          business_hours?: string | null;
          email?: string | null;
          id?: boolean;
          phone?: string | null;
          updated_at?: string;
          whatsapp?: string | null;
        };
        Relationships: [];
      };
      staff_members: {
        Row: {
          created_at: string;
          created_by: string | null;
          is_active: boolean;
          role: Database["public"]["Enums"]["staff_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          is_active?: boolean;
          role: Database["public"]["Enums"]["staff_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          is_active?: boolean;
          role?: Database["public"]["Enums"]["staff_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      whatsapp_clicks: {
        Row: {
          country: string | null;
          created_at: string;
          id: number;
          page: string;
        };
        ComputedFields: never;
        Insert: {
          country?: string | null;
          created_at?: string;
          id?: never;
          page: string;
        };
        Update: {
          country?: string | null;
          created_at?: string;
          id?: never;
          page?: string;
        };
        Relationships: [];
      };
      whatsapp_conversations: {
        Row: {
          answers: NonNullable<Json>;
          created_at: string;
          last_inbound_at: string | null;
          paused_until: string | null;
          profile_name: string | null;
          quote_request_id: string | null;
          step: string;
          updated_at: string;
          wa_id: string;
        };
        ComputedFields: never;
        Insert: {
          answers?: NonNullable<Json>;
          created_at?: string;
          last_inbound_at?: string | null;
          paused_until?: string | null;
          profile_name?: string | null;
          quote_request_id?: string | null;
          step?: string;
          updated_at?: string;
          wa_id: string;
        };
        Update: {
          answers?: NonNullable<Json>;
          created_at?: string;
          last_inbound_at?: string | null;
          paused_until?: string | null;
          profile_name?: string | null;
          quote_request_id?: string | null;
          step?: string;
          updated_at?: string;
          wa_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversations_quote_request_id_fkey";
            columns: ["quote_request_id"];
            isOneToOne: false;
            referencedRelation: "quote_requests";
            referencedColumns: ["id"];
          },
        ];
      };
      whatsapp_messages: {
        Row: {
          body: string | null;
          created_at: string;
          direction: string;
          id: number;
          kind: string;
          wa_id: string;
          wa_message_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          direction: string;
          id?: never;
          kind: string;
          wa_id: string;
          wa_message_id?: string | null;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          direction?: string;
          id?: never;
          kind?: string;
          wa_id?: string;
          wa_message_id?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      _is_trusted_context: { Args: Record<PropertyKey, never>; Returns: boolean };
      _notify_account: {
        Args: {
          p_account: string;
          p_body: string;
          p_kind: string;
          p_link: string;
          p_title: string;
        };
        Returns: undefined;
      };
      _notify_staff: {
        Args: {
          p_admins_only: boolean;
          p_body: string;
          p_kind: string;
          p_link: string;
          p_title: string;
        };
        Returns: undefined;
      };
      _quote_request_accepts_file: { Args: { p_name: string }; Returns: boolean };
      _refresh_artwork_gate: { Args: { p_order_id: string }; Returns: undefined };
      _try_uuid: { Args: { p: string }; Returns: string };
      _valid_enquiry_form: { Args: { p_form: Json }; Returns: boolean };
      accept_quotation: {
        Args: {
          p_customer_po_reference?: string;
          p_delivery_address_id?: string;
          p_note?: string;
          p_quotation_id: string;
        };
        Returns: string;
      };
      authorize_order_payment: {
        Args: {
          p_basis: Database["public"]["Enums"]["payment_authorization_basis"];
          p_note?: string;
          p_order_id: string;
        };
        Returns: undefined;
      };
      cancel_enquiry: { Args: { p_enquiry_id: string }; Returns: undefined };
      close_enquiry: { Args: { p_enquiry_id: string; p_reason: string }; Returns: undefined };
      create_customer_account: {
        Args: {
          p_account_type: Database["public"]["Enums"]["account_type"];
          p_billing_email?: string;
          p_display_name: string;
          p_legal_name?: string;
          p_phone?: string;
          p_tax_registration_no?: string;
        };
        Returns: string;
      };
      create_reorder_enquiry: { Args: { p_notes?: string; p_order_id: string }; Returns: string };
      decide_artwork: {
        Args: {
          p_comment?: string;
          p_decision: Database["public"]["Enums"]["approval_decision"];
          p_on_behalf?: boolean;
          p_version_id: string;
        };
        Returns: string;
      };
      decline_quotation: {
        Args: { p_quotation_id: string; p_reason?: string };
        Returns: undefined;
      };
      is_account_approver: { Args: { p_account_id: string }; Returns: boolean };
      is_account_member: { Args: { p_account_id: string }; Returns: boolean };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean };
      my_context: { Args: Record<PropertyKey, never>; Returns: Json };
      next_document_number: { Args: { p_prefix: string }; Returns: string };
      revoke_payment_authorization: {
        Args: { p_order_id: string; p_reason: string };
        Returns: undefined;
      };
      submit_quote_request: {
        Args: {
          p_city?: string;
          p_company_name?: string;
          p_contact_name: string;
          p_country_code?: string;
          p_delivery_city?: string;
          p_email?: string;
          p_lead_source?: string;
          p_notes?: string;
          p_phone: string;
          p_product_slug?: string;
          p_quantity: number;
          p_request_type: string;
          p_required_by?: string;
          p_specifications?: Json;
        };
        Returns: {
          id: string;
          request_number: string;
        }[];
      };
      transition_order_status: {
        Args: {
          p_note?: string;
          p_order_id: string;
          p_to: Database["public"]["Enums"]["order_status"];
        };
        Returns: undefined;
      };
    };
    Enums: {
      account_type: "individual" | "business";
      approval_decision: "approved" | "changes_requested";
      artwork_version_kind: "customer_upload" | "proof";
      delivery_method: "courier" | "company_vehicle" | "customer_pickup" | "other";
      enquiry_status: "submitted" | "under_review" | "quoted" | "closed" | "cancelled";
      enquiry_type: "product" | "custom" | "reorder";
      job_status: "planned" | "in_progress" | "on_hold" | "completed" | "cancelled";
      member_role: "owner" | "approver" | "member";
      order_event_type:
        | "created"
        | "status_changed"
        | "artwork_approved"
        | "artwork_changes_requested"
        | "artwork_approval_reset"
        | "payment_recorded"
        | "payment_verified"
        | "payment_rejected"
        | "payment_refunded"
        | "payment_authorized"
        | "payment_authorization_revoked"
        | "shipment_updated"
        | "note";
      order_status:
        | "confirmed"
        | "in_production"
        | "quality_check"
        | "ready_for_dispatch"
        | "dispatched"
        | "delivered"
        | "completed"
        | "on_hold"
        | "cancelled";
      payment_authorization_basis: "deposit_received" | "paid_in_full" | "credit_terms";
      payment_method: "bank_transfer" | "cash" | "cheque" | "card" | "online_gateway" | "other";
      payment_status: "pending_verification" | "verified" | "rejected" | "refunded";
      production_route: "in_house" | "partner";
      qc_result: "pass" | "fail" | "rework";
      quotation_status:
        "draft" | "issued" | "accepted" | "declined" | "expired" | "superseded" | "withdrawn";
      quote_request_status: "new" | "contacted" | "converted" | "closed" | "spam";
      shipment_status:
        "preparing" | "dispatched" | "in_transit" | "delivered" | "failed" | "returned";
      staff_role: "admin" | "production";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      account_type: ["individual", "business"],
      approval_decision: ["approved", "changes_requested"],
      artwork_version_kind: ["customer_upload", "proof"],
      delivery_method: ["courier", "company_vehicle", "customer_pickup", "other"],
      enquiry_status: ["submitted", "under_review", "quoted", "closed", "cancelled"],
      enquiry_type: ["product", "custom", "reorder"],
      job_status: ["planned", "in_progress", "on_hold", "completed", "cancelled"],
      member_role: ["owner", "approver", "member"],
      order_event_type: [
        "created",
        "status_changed",
        "artwork_approved",
        "artwork_changes_requested",
        "artwork_approval_reset",
        "payment_recorded",
        "payment_verified",
        "payment_rejected",
        "payment_refunded",
        "payment_authorized",
        "payment_authorization_revoked",
        "shipment_updated",
        "note",
      ],
      order_status: [
        "confirmed",
        "in_production",
        "quality_check",
        "ready_for_dispatch",
        "dispatched",
        "delivered",
        "completed",
        "on_hold",
        "cancelled",
      ],
      payment_authorization_basis: ["deposit_received", "paid_in_full", "credit_terms"],
      payment_method: ["bank_transfer", "cash", "cheque", "card", "online_gateway", "other"],
      payment_status: ["pending_verification", "verified", "rejected", "refunded"],
      production_route: ["in_house", "partner"],
      qc_result: ["pass", "fail", "rework"],
      quotation_status: [
        "draft",
        "issued",
        "accepted",
        "declined",
        "expired",
        "superseded",
        "withdrawn",
      ],
      quote_request_status: ["new", "contacted", "converted", "closed", "spam"],
      shipment_status: ["preparing", "dispatched", "in_transit", "delivered", "failed", "returned"],
      staff_role: ["admin", "production"],
    },
  },
} as const;
