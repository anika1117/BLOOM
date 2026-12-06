import { supabase } from '@/lib/supabase';

export interface BloomAISource {
  filename: string;
  page: number;
}

export interface BloomAIAnswer {
  answer: string;
  sources: BloomAISource[];
}

export interface BloomAIHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export class BloomAIError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BloomAIError';
  }
}

const MAX_QUESTION_LENGTH = 2_000;
const REQUEST_TIMEOUT_MS = 180_000;
const MAX_HISTORY_MESSAGES = 6;
const MAX_HISTORY_MESSAGE_LENGTH = 1_500;

export async function askBloomAI(
  question: string,
  history: BloomAIHistoryMessage[] = [],
): Promise<BloomAIAnswer> {
  const trimmedQuestion = question.trim();
  if (!trimmedQuestion) throw new BloomAIError('Enter a question before sending it.');
  if (trimmedQuestion.length > MAX_QUESTION_LENGTH) {
    throw new BloomAIError(`Please keep your question under ${MAX_QUESTION_LENGTH.toLocaleString()} characters.`);
  }

  const configuredApiUrl = import.meta.env.VITE_BLOOM_AI_API_URL?.trim();
  // Keep local development usable when the optional Vite value was not added to .env.
  // Production must configure an explicit backend URL instead of silently targeting localhost.
  const rawApiUrl = configuredApiUrl || (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '');
  if (!rawApiUrl) {
    throw new BloomAIError('BLOOM AI is not configured yet. Set VITE_BLOOM_AI_API_URL and try again.');
  }
  let parsedApiUrl: URL;
  try {
    parsedApiUrl = new URL(rawApiUrl);
  } catch {
    throw new BloomAIError('BLOOM AI has an invalid API URL. Check VITE_BLOOM_AI_API_URL and try again.');
  }
  const isLoopback = parsedApiUrl.hostname === 'localhost'
    || parsedApiUrl.hostname === '127.0.0.1'
    || parsedApiUrl.hostname === '[::1]';
  if (parsedApiUrl.protocol !== 'https:' && !(parsedApiUrl.protocol === 'http:' && isLoopback)) {
    throw new BloomAIError('BLOOM AI must use HTTPS. HTTP is allowed only for localhost development.');
  }
  if (parsedApiUrl.username || parsedApiUrl.password || parsedApiUrl.search || parsedApiUrl.hash) {
    throw new BloomAIError('BLOOM AI API URL must not contain credentials, a query string, or a fragment.');
  }
  const apiUrl = parsedApiUrl.toString().replace(/\/+$/, '');

  const { data, error } = await supabase.auth.getSession();
  if (error) throw new BloomAIError('Your sign-in session could not be checked. Please sign in again and retry.');
  const accessToken = data.session?.access_token;
  if (!accessToken) throw new BloomAIError('Your sign-in session has expired. Please sign in again and retry.');

  const boundedHistory = history.slice(-MAX_HISTORY_MESSAGES).map(({ role, content }) => ({
    role,
    // Stored assistant messages append citations for display; citations must come from this request's retrieval.
    content: (role === 'assistant' ? content.replace(/\n\nSources:\n[\s\S]*$/i, '') : content)
      .slice(-MAX_HISTORY_MESSAGE_LENGTH),
  }));

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${apiUrl}/api/chat`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ question: trimmedQuestion, history: boundedHistory }),
      signal: controller.signal,
    });

    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const detail = payload && typeof payload === 'object' && 'detail' in payload
        && typeof payload.detail === 'string'
        ? payload.detail
        : 'BLOOM AI could not answer right now. Please retry in a moment.';
      throw new BloomAIError(detail);
    }

    if (!payload || typeof payload !== 'object' || !('answer' in payload)
      || typeof payload.answer !== 'string' || !('sources' in payload) || !Array.isArray(payload.sources)) {
      throw new BloomAIError('BLOOM AI returned an invalid response. Please retry.');
    }

    const sources = payload.sources.flatMap((source): BloomAISource[] => {
      if (!source || typeof source !== 'object' || !('filename' in source) || typeof source.filename !== 'string'
        || !('page' in source) || typeof source.page !== 'number' || !Number.isInteger(source.page)) return [];
      return [{ filename: source.filename, page: source.page }];
    });

    return { answer: payload.answer, sources };
  } catch (error) {
    if (error instanceof BloomAIError) throw error;
    if (controller.signal.aborted) {
      throw new BloomAIError('BLOOM AI took too long to respond. Your question is still available to retry.');
    }
    throw new BloomAIError('Could not connect to BLOOM AI. Check that its local server is running, then retry.');
  } finally {
    window.clearTimeout(timeout);
  }
}
