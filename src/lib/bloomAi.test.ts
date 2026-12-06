import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const supabaseMock = vi.hoisted(() => ({ auth: { getSession: vi.fn() } }));
vi.mock('./supabase', () => ({ supabase: supabaseMock }));

import { askBloomAI } from './bloomAi';

describe('BLOOM-AI API URL security', () => {
  beforeEach(() => {
    vi.stubEnv('DEV', false);
    supabaseMock.auth.getSession.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('rejects remote HTTP endpoints before retrieving or sending an access token', async () => {
    vi.stubEnv('VITE_BLOOM_AI_API_URL', 'http://chat.example.com');

    await expect(askBloomAI('What is PCOS?')).rejects.toThrow('must use HTTPS');
    expect(supabaseMock.auth.getSession).not.toHaveBeenCalled();
  });

  it('accepts HTTPS endpoints and proceeds to session verification', async () => {
    vi.stubEnv('VITE_BLOOM_AI_API_URL', 'https://chat.example.com');
    supabaseMock.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });

    await expect(askBloomAI('What is PCOS?')).rejects.toThrow('session has expired');
    expect(supabaseMock.auth.getSession).toHaveBeenCalledOnce();
  });
});
