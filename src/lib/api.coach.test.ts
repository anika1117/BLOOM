import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type TestRow = {
  id: string;
  user_id: string;
  role: 'user' | 'coach';
  content: string;
  created_at: string;
};

const supabaseMock = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('./supabase', () => ({ supabase: supabaseMock }));

import { addCoachMessage, fetchCoachMessages } from './api';

let rows: TestRow[];
let nextUpsertError: { message: string } | null;

function makeQuery() {
  let operation: 'select' | 'upsert' = 'select';
  let payload: Partial<TestRow> | null = null;
  const filters: Array<[keyof TestRow, string]> = [];
  const ordering: Array<[keyof TestRow, boolean]> = [];
  let range: [number, number] | null = null;

  const execute = (single = false) => {
    if (operation === 'upsert' && payload) {
      if (nextUpsertError) {
        const error = nextUpsertError;
        nextUpsertError = null;
        return { data: null, error };
      }
      const index = rows.findIndex((row) => row.id === payload?.id);
      const row: TestRow = {
        id: payload.id!,
        user_id: payload.user_id!,
        role: payload.role!,
        content: payload.content!,
        created_at: rows[index]?.created_at ?? new Date(Date.UTC(2026, 0, 1, 0, 0, rows.length)).toISOString(),
      };
      if (index >= 0) rows[index] = row;
      else rows.push(row);
      return { data: { ...row }, error: null };
    }

    let selected = rows.filter((row) => filters.every(([key, value]) => row[key] === value));
    for (const [key, ascending] of [...ordering].reverse()) {
      selected = selected.sort((left, right) => {
        const result = String(left[key]).localeCompare(String(right[key]));
        return ascending ? result : -result;
      });
    }
    if (range) selected = selected.slice(range[0], range[1] + 1);
    return { data: single ? selected[0] ?? null : selected.map((row) => ({ ...row })), error: null };
  };

  const query = {
    select: () => { if (operation !== 'upsert') operation = 'select'; return query; },
    upsert: (value: Partial<TestRow>) => { operation = 'upsert'; payload = value; return query; },
    eq: (key: keyof TestRow, value: string) => { filters.push([key, value]); return query; },
    order: (key: keyof TestRow, options: { ascending: boolean }) => { ordering.push([key, options.ascending]); return query; },
    range: (from: number, to: number) => { range = [from, to]; return query; },
    single: async () => execute(true),
    then: (resolve: (value: ReturnType<typeof execute>) => unknown, reject: (reason: unknown) => unknown) =>
      Promise.resolve(execute()).then(resolve, reject),
  };
  return query;
}

describe('coach message persistence', () => {
  beforeEach(() => {
    rows = [];
    nextUpsertError = null;
    supabaseMock.from.mockImplementation((table: string) => {
      if (table !== 'coach_messages') throw new Error(`Unexpected table: ${table}`);
      return makeQuery();
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('saves user questions and AI responses as separate confirmed rows', async () => {
    const userMessage = await addCoachMessage('user-a', 'user', 'What is PCOS?', 'message-user');
    const assistantMessage = await addCoachMessage('user-a', 'coach', 'PCOS is...', 'message-coach');

    expect(userMessage).toMatchObject({ id: 'message-user', user_id: 'user-a', role: 'user' });
    expect(assistantMessage).toMatchObject({ id: 'message-coach', user_id: 'user-a', role: 'coach' });
    expect(rows).toHaveLength(2);
  });

  it('rehydrates saved messages after a fresh load in chronological order', async () => {
    await addCoachMessage('user-a', 'user', 'First question', 'first');
    await addCoachMessage('user-a', 'coach', 'First answer', 'second');

    const reopenedConversation = await fetchCoachMessages('user-a');

    expect(reopenedConversation.map((message) => message.content)).toEqual(['First question', 'First answer']);
  });

  it('loads every page and only rows for the authenticated user', async () => {
    rows = Array.from({ length: 502 }, (_, index) => ({
      id: `a-${index}`,
      user_id: 'user-a',
      role: index % 2 === 0 ? 'user' as const : 'coach' as const,
      content: `message-${index}`,
      created_at: new Date(Date.UTC(2026, 0, 1, 0, 0, index)).toISOString(),
    })).reverse();
    rows.push({ id: 'other-user', user_id: 'user-b', role: 'user', content: 'private', created_at: new Date().toISOString() });

    const messages = await fetchCoachMessages('user-a');

    expect(messages).toHaveLength(502);
    expect(messages.every((message) => message.user_id === 'user-a')).toBe(true);
    expect(messages[0].content).toBe('message-0');
    expect(messages[messages.length - 1].content).toBe('message-501');
  });

  it('retries the same message ID without creating a duplicate', async () => {
    await addCoachMessage('user-a', 'user', 'Retry-safe question', 'stable-id');
    await addCoachMessage('user-a', 'user', 'Retry-safe question', 'stable-id');

    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe('stable-id');
  });

  it('propagates failed writes instead of silently dropping a message', async () => {
    nextUpsertError = { message: 'database unavailable' };

    await expect(addCoachMessage('user-a', 'coach', 'Answer', 'failed-id')).rejects.toMatchObject({
      message: 'database unavailable',
    });
    expect(rows).toHaveLength(0);
  });
});
