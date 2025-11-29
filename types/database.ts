/**
 * Supabase Database Types
 * Auto-generated types would be fetched from Supabase CLI in production
 * This provides the base structure for the application
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type SubscriptionTier = 'free' | 'pro' | 'studio';
export type SubscriptionStatus = 'active' | 'canceled' | 'past_due' | 'trialing';
export type NotificationType = 'new_follower' | 'like' | 'comment' | 'mention' | 'dm' | 'system' | 'featured';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          username: string;
          display_name: string | null;
          avatar_url: string | null;
          cover_url: string | null;
          bio: string | null;
          is_premium: boolean;
          tier: SubscriptionTier;
          followers_count: number;
          following_count: number;
          total_likes: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          username: string;
          display_name?: string | null;
          avatar_url?: string | null;
          cover_url?: string | null;
          bio?: string | null;
          is_premium?: boolean;
          tier?: SubscriptionTier;
          followers_count?: number;
          following_count?: number;
          total_likes?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          username?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          cover_url?: string | null;
          bio?: string | null;
          is_premium?: boolean;
          tier?: SubscriptionTier;
          followers_count?: number;
          following_count?: number;
          total_likes?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      avatars: {
        Row: {
          id: string;
          user_id: string;
          image_url: string;
          prompt: string;
          is_public: boolean;
          likes_count: number;
          comments_count: number;
          parent_id: string | null;
          created_at: string;
          nft_contract_address: string | null;
          nft_token_address: string | null;
          nft_minted_at: string | null;
          nft_metadata_uri: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          image_url: string;
          prompt: string;
          is_public?: boolean;
          likes_count?: number;
          comments_count?: number;
          parent_id?: string | null;
          created_at?: string;
          nft_contract_address?: string | null;
          nft_token_address?: string | null;
          nft_minted_at?: string | null;
          nft_metadata_uri?: string | null;
        };
        Update: {
          user_id?: string;
          image_url?: string;
          prompt?: string;
          is_public?: boolean;
          likes_count?: number;
          comments_count?: number;
          parent_id?: string | null;
          nft_contract_address?: string | null;
          nft_token_address?: string | null;
          nft_minted_at?: string | null;
          nft_metadata_uri?: string | null;
        };
        Relationships: [];
      };
      collections: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          description: string | null;
          cover_url: string | null;
          cover_avatar_id: string | null;
          is_public: boolean;
          avatar_count: number;
          order_index: number;
          tags: string[];
          template_type: string | null;
          smart_criteria: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          description?: string | null;
          cover_url?: string | null;
          cover_avatar_id?: string | null;
          is_public?: boolean;
          avatar_count?: number;
          order_index?: number;
          tags?: string[];
          template_type?: string | null;
          smart_criteria?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          cover_url?: string | null;
          cover_avatar_id?: string | null;
          is_public?: boolean;
          avatar_count?: number;
          order_index?: number;
          tags?: string[];
          template_type?: string | null;
          smart_criteria?: Json | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      collection_avatars: {
        Row: {
          collection_id: string;
          avatar_id: string;
          added_at: string;
          order_index: number;
        };
        Insert: {
          collection_id: string;
          avatar_id: string;
          added_at?: string;
          order_index?: number;
        };
        Update: {
          order_index?: number;
        };
        Relationships: [];
      };
      likes: {
        Row: {
          user_id: string;
          avatar_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          avatar_id: string;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      comments: {
        Row: {
          id: string;
          user_id: string;
          avatar_id: string;
          parent_id: string | null;
          content: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          avatar_id: string;
          parent_id?: string | null;
          content: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          content?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "comments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      follows: {
        Row: {
          follower_id: string;
          following_id: string;
          created_at: string;
        };
        Insert: {
          follower_id: string;
          following_id: string;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: NotificationType;
          actor_id: string | null;
          target_type: string | null;
          target_id: string | null;
          message: string | null;
          read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: NotificationType;
          actor_id?: string | null;
          target_type?: string | null;
          target_id?: string | null;
          message?: string | null;
          read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: NotificationType;
          actor_id?: string | null;
          target_type?: string | null;
          target_id?: string | null;
          message?: string | null;
          read?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      conversations: {
        Row: {
          id: string;
          participant_1: string;
          participant_2: string;
          last_message_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          participant_1: string;
          participant_2: string;
          last_message_at?: string;
          created_at?: string;
        };
        Update: {
          last_message_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string;
          content: string;
          avatar_id: string | null;
          read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_id: string;
          content: string;
          avatar_id?: string | null;
          read?: boolean;
          created_at?: string;
        };
        Update: {
          read?: boolean;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          user_id: string;
          tier: SubscriptionTier;
          status: SubscriptionStatus;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          current_period_start: string | null;
          current_period_end: string | null;
          cancel_at_period_end: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          tier?: SubscriptionTier;
          status?: SubscriptionStatus;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          current_period_start?: string | null;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          tier?: SubscriptionTier;
          status?: SubscriptionStatus;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          current_period_start?: string | null;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      generation_usage: {
        Row: {
          user_id: string;
          month: string; // YYYY-MM format
          generation_count: number;
          edit_count: number;
        };
        Insert: {
          user_id: string;
          month: string;
          generation_count?: number;
          edit_count?: number;
        };
        Update: {
          generation_count?: number;
          edit_count?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      increment_generation_count: {
        Args: {
          p_user_id: string;
          p_month: string;
        };
        Returns: undefined;
      };
      increment_edit_count: {
        Args: {
          p_user_id: string;
          p_month: string;
        };
        Returns: undefined;
      };
      search_avatars: {
        Args: {
          search_query: string;
          result_limit?: number;
          result_offset?: number;
        };
        Returns: {
          id: string;
          user_id: string;
          image_url: string;
          prompt: string;
          is_public: boolean;
          likes_count: number;
          comments_count: number;
          created_at: string;
          rank: number;
        }[];
      };
    };
    Enums: {
      subscription_tier: SubscriptionTier;
      subscription_status: SubscriptionStatus;
      notification_type: NotificationType;
    };
  };
}

// Convenience types for easier access
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export type DBAvatar = Database['public']['Tables']['avatars']['Row'];
export type DBAvatarInsert = Database['public']['Tables']['avatars']['Insert'];
export type DBAvatarUpdate = Database['public']['Tables']['avatars']['Update'];

export type Collection = Database['public']['Tables']['collections']['Row'];
export type CollectionInsert = Database['public']['Tables']['collections']['Insert'];
export type CollectionUpdate = Database['public']['Tables']['collections']['Update'];

export type Like = Database['public']['Tables']['likes']['Row'];
export type Comment = Database['public']['Tables']['comments']['Row'];
export type CommentInsert = Database['public']['Tables']['comments']['Insert'];

export type Follow = Database['public']['Tables']['follows']['Row'];
export type Notification = Database['public']['Tables']['notifications']['Row'];
export type NotificationInsert = Database['public']['Tables']['notifications']['Insert'];

export type Conversation = Database['public']['Tables']['conversations']['Row'];
export type Message = Database['public']['Tables']['messages']['Row'];
export type MessageInsert = Database['public']['Tables']['messages']['Insert'];

export type Subscription = Database['public']['Tables']['subscriptions']['Row'];
export type GenerationUsage = Database['public']['Tables']['generation_usage']['Row'];

// Extended types with relations
export interface AvatarWithCreator extends DBAvatar {
  creator: Profile;
  is_liked?: boolean;
}

export interface CommentWithAuthor extends Comment {
  author: Profile;
  replies?: CommentWithAuthor[];
}

export interface ConversationWithParticipant extends Conversation {
  other_participant: Profile;
  last_message?: Message;
  unread_count: number;
}

export interface NotificationWithActor extends Notification {
  actor?: Profile;
}

// Collection query options
export interface CollectionQueryOptions {
  search?: string;
  filter?: {
    isPublic?: boolean;
    minAvatarCount?: number;
    maxAvatarCount?: number;
  };
  sortBy?: 'name' | 'created_at' | 'updated_at' | 'avatar_count' | 'order_index';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

// Collection avatar query options
export interface CollectionAvatarQueryOptions {
  search?: string;
  sortBy?: 'added_at' | 'order_index' | 'created_at';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

