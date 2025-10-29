import { supabase } from './supabase';

export interface ChatConversation {
  id: string;
  user_id: string;
  message: string;
  ai_response: string;
  auto_logged_data?: any;
  glucose_context?: any;
  created_at: string;
}

export class ChatMessageService {
  static async logConversation({
    message,
    ai_response,
    auto_logged_data = null,
    glucose_context = null,
  }: {
    message: string;
    ai_response: string;
    auto_logged_data?: any;
    glucose_context?: any;
  }) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.id) {
      throw new Error('User not authenticated');
    }
    const { data, error } = await supabase
      .from('chat_conversations')
      .insert([
        {
          user_id: user.id,
          message,
          ai_response,
          auto_logged_data,
          glucose_context,
        },
      ])
      .select()
      .single();
    if (error) {
      throw new Error(`Error logging conversation: ${error.message}`);
    }
    return data;
  }

  static async getConversations(limit: number = 50) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.id) {
      throw new Error('User not authenticated');
    }
    const { data, error } = await supabase
      .from('chat_conversations')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(limit);
    if (error) {
      throw new Error(`Error fetching conversations: ${error.message}`);
    }
    return data || [];
  }
} 