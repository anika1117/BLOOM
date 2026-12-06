import { supabase } from './supabase';
import type { Notification } from './types';

// ----- Notifications
export async function fetchNotifications(userId: string): Promise<Notification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw error;
  return (data ?? []) as Notification[];
}

export async function markNotificationRead(id: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', id);
  if (error) throw error;
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .eq('read', false);
  if (error) throw error;
}

export async function addNotification(userId: string, n: { title: string; body: string; category?: string; icon?: string; actionRoute?: string }): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .insert({
      user_id: userId,
      title: n.title,
      body: n.body,
      category: n.category ?? 'general',
      icon: n.icon ?? '🌸',
      action_route: n.actionRoute ?? null,
    });
  if (error) throw error;
}

// Avoid duplicate notifications within the same local calendar day
export async function hasNotificationToday(userId: string, category: string): Promise<boolean> {
  const now = new Date();
  const localStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const localEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('category', category)
    .gte('created_at', localStart.toISOString())
    .lt('created_at', localEnd.toISOString());
  if (error) throw error;
  return (count ?? 0) > 0;
}
