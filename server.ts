import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, GenerateContentResponse } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';
const PRIMARY_TIMEOUT_MS = 8000;
const FALLBACK_TIMEOUT_MS = 20000;

app.use(express.json({ limit: '10mb' }));

let cachedClient: { apiKey: string; client: GoogleGenAI } | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const rawApiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!rawApiKey || rawApiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (cachedClient && cachedClient.apiKey === rawApiKey) {
    return cachedClient.client;
  }
  const client = new GoogleGenAI({
    apiKey: rawApiKey,
    httpOptions: {
      timeout: FALLBACK_TIMEOUT_MS,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  cachedClient = { apiKey: rawApiKey, client };
  return client;
}

const DEFAULT_SYSTEM_PROMPT = `You are Matrix AI, the intelligent assistant and operating system co-pilot inside Aetheris Liquid OS.
You assist users with:
- Office productivity: drafting documents, writing Excel/spreadsheet formulas, outlining PowerPoint slide decks, and planning projects.
- Engineering & architecture: TypeScript, React, CSS, algorithms, debugging, and system design.
- General knowledge, analysis, writing, and math.
Be direct, accurate, well-structured, and genuinely helpful. Use clean Markdown (headings, lists, and fenced code blocks) where appropriate.`;

interface IncomingMessage {
  role: string;
  content: string;
}

function buildConversationContents(messages: IncomingMessage[]) {
  const valid = messages.filter((m) => typeof m?.content === 'string' && m.content.trim().length > 0);

  let startIdx = 0;
  while (startIdx < valid.length && valid[startIdx].role !== 'user') {
    startIdx++;
  }

  const contents: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
  for (let i = startIdx; i < valid.length; i++) {
    const role: 'user' | 'model' = valid[i].role === 'user' ? 'user' : 'model';
    const text = valid[i].content.trim();
    const last = contents[contents.length - 1];
    if (last && last.role === role) {
      last.parts[0].text += `\n\n${text}`;
    } else {
      contents.push({ role, parts: [{ text }] });
    }
  }

  return contents;
}

function classifyGeminiError(err: any): { status: number; message: string; code: string; retryable: boolean } {
  const rawMsg = String(err?.message || err || 'Unknown Gemini API error');
  const statusCode = Number(err?.status || err?.code || 0);

  if (
    statusCode === 403 ||
    rawMsg.includes('PERMISSION_DENIED') ||
    rawMsg.includes('API_KEY_INVALID') ||
    rawMsg.toLowerCase().includes('api key not valid')
  ) {
    return {
      status: 403,
      code: 'INVALID_API_KEY',
      retryable: false,
      message:
        'Your Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in the Settings > Secrets panel.',
    };
  }

  if (statusCode === 429 || rawMsg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      retryable: true,
      message:
        'Gemini API rate limit or quota reached. Please wait a moment and try again, or check your key in Settings > Secrets.',
    };
  }

  if (statusCode === 404 || rawMsg.includes('NOT_FOUND')) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      retryable: true,
      message: 'The requested Gemini model is currently unavailable.',
    };
  }

  if (statusCode === 400 || rawMsg.includes('INVALID_ARGUMENT')) {
    return {
      status: 400,
      code: 'INVALID_REQUEST',
      retryable: false,
      message: `Invalid request sent to Gemini: ${rawMsg}`,
    };
  }

  if (
    statusCode === 503 ||
    statusCode === 504 ||
    rawMsg.includes('UNAVAILABLE') ||
    rawMsg.toLowerCase().includes('high demand') ||
    rawMsg.toLowerCase().includes('timeout') ||
    rawMsg.toLowerCase().includes('aborted')
  ) {
    return {
      status: 503,
      code: 'SERVICE_BUSY',
      retryable: true,
      message: 'The Gemini model is experiencing temporary high demand. Please try again in a moment.',
    };
  }

  return {
    status: 502,
    code: 'UPSTREAM_ERROR',
    retryable: true,
    message: `Unable to reach Gemini service: ${rawMsg}`,
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function buildConfig(modelName: string, systemInstruction: string) {
  if (modelName === PRIMARY_MODEL) {
    return {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    };
  }
  return {
    systemInstruction,
  };
}

// Health / configuration status check (never exposes secret values)
app.get('/api/matrix/status', (_req, res) => {
  const ai = getGeminiClient();
  res.json({
    configured: Boolean(ai),
    model: PRIMARY_MODEL,
  });
});

// Matrix AI Streaming Chat API (SSE)
app.post('/api/matrix/chat/stream', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      code: 'MISSING_API_KEY',
      error: 'Gemini API key is not configured. Please set GEMINI_API_KEY in the Settings > Secrets panel.',
    });
  }

  const { messages, systemPrompt } = req.body || {};
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Messages array is required.', code: 'BAD_REQUEST' });
  }

  const contents = buildConversationContents(messages);
  if (contents.length === 0 || contents[contents.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'A user message is required.', code: 'BAD_REQUEST' });
  }

  const systemInstruction = systemPrompt || DEFAULT_SYSTEM_PROMPT;
  const modelsToTry = [PRIMARY_MODEL, FALLBACK_MODEL];
  let lastError: any = null;
  const attemptNotes: string[] = [];

  for (const modelName of modelsToTry) {
    const t0 = Date.now();
    const timeoutMs = modelName === PRIMARY_MODEL ? PRIMARY_TIMEOUT_MS : FALLBACK_TIMEOUT_MS;
    try {
      const streamResponse = await withTimeout(
        ai.models.generateContentStream({
          model: modelName,
          contents,
          config: buildConfig(modelName, systemInstruction),
        }),
        timeoutMs,
        modelName
      );

      // Wait for first chunk inside timeout before committing SSE headers so failover is seamless
      const iterator = streamResponse[Symbol.asyncIterator]();
      const firstResult = await withTimeout(iterator.next(), timeoutMs, `${modelName} first token`);

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      let closed = false;
      req.on('close', () => {
        closed = true;
      });

      let emittedAny = false;
      const emitChunk = (chunk: unknown) => {
        const c = chunk as GenerateContentResponse;
        const text = c?.text;
        if (text) {
          emittedAny = true;
          res.write(`data: ${JSON.stringify({ text, model: modelName })}\n\n`);
        }
      };

      if (!firstResult.done && !closed) {
        emitChunk(firstResult.value);
      }

      if (!firstResult.done) {
        while (!closed) {
          const nextResult = await iterator.next();
          if (nextResult.done) break;
          emitChunk(nextResult.value);
        }
      }

      if (!closed) {
        if (!emittedAny) {
          res.write(`data: ${JSON.stringify({ error: 'Received an empty response from Gemini.', code: 'EMPTY_RESPONSE' })}\n\n`);
        } else {
          res.write(`data: ${JSON.stringify({ done: true, model: modelName })}\n\n`);
        }
        res.end();
      }
      return;
    } catch (err: any) {
      lastError = err;
      const elapsed = Date.now() - t0;
      const classified = classifyGeminiError(err);
      attemptNotes.push(`${modelName}: ${classified.code} (${elapsed}ms)`);
      console.warn(`[Matrix AI Stream] ${modelName} failed in ${elapsed}ms:`, err?.message || err);

      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: classified.message, code: classified.code })}\n\n`);
        res.end();
        return;
      }

      if (!classified.retryable) {
        return res.status(classified.status).json({
          error: classified.message,
          code: classified.code,
          attempts: attemptNotes,
        });
      }
    }
  }

  const finalErr = classifyGeminiError(lastError);
  return res.status(finalErr.status).json({
    error: finalErr.message,
    code: finalErr.code,
    attempts: attemptNotes,
  });
});

// Matrix AI Standard JSON Chat API
app.post('/api/matrix/chat', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      code: 'MISSING_API_KEY',
      error: 'Gemini API key is not configured. Please set GEMINI_API_KEY in the Settings > Secrets panel.',
    });
  }

  const { messages, systemPrompt } = req.body || {};
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Messages array is required.', code: 'BAD_REQUEST' });
  }

  const contents = buildConversationContents(messages);
  if (contents.length === 0 || contents[contents.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'A user message is required.', code: 'BAD_REQUEST' });
  }

  const systemInstruction = systemPrompt || DEFAULT_SYSTEM_PROMPT;
  const modelsToTry = [PRIMARY_MODEL, FALLBACK_MODEL];
  let lastError: any = null;
  const attemptNotes: string[] = [];

  for (const modelName of modelsToTry) {
    const t0 = Date.now();
    const timeoutMs = modelName === PRIMARY_MODEL ? PRIMARY_TIMEOUT_MS : FALLBACK_TIMEOUT_MS;
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: modelName,
          contents,
          config: buildConfig(modelName, systemInstruction),
        }),
        timeoutMs,
        modelName
      );

      const replyText = response.text || '';
      if (replyText) {
        return res.json({ reply: replyText, model: modelName });
      }
    } catch (err: any) {
      lastError = err;
      const elapsed = Date.now() - t0;
      const classified = classifyGeminiError(err);
      attemptNotes.push(`${modelName}: ${classified.code} (${elapsed}ms)`);
      console.warn(`[Matrix AI Chat] ${modelName} failed in ${elapsed}ms:`, err?.message || err);
      if (!classified.retryable) {
        return res.status(classified.status).json({
          error: classified.message,
          code: classified.code,
          attempts: attemptNotes,
        });
      }
    }
  }

  const finalErr = classifyGeminiError(lastError);
  return res.status(finalErr.status).json({
    error: finalErr.message,
    code: finalErr.code,
    attempts: attemptNotes,
  });
});

// Matrix AI Quick Prompt
app.post('/api/matrix/quick', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      code: 'MISSING_API_KEY',
      error: 'Gemini API key is not configured. Please set GEMINI_API_KEY in the Settings > Secrets panel.',
    });
  }

  const { prompt, context } = req.body || {};
  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: 'Prompt is required.', code: 'BAD_REQUEST' });
  }

  const systemInstruction =
    'You are Matrix AI, the operating system copilot. Provide a concise, immediate, accurate answer.';
  const modelsToTry = [PRIMARY_MODEL, FALLBACK_MODEL];
  let lastError: any = null;
  const attemptNotes: string[] = [];

  for (const modelName of modelsToTry) {
    const t0 = Date.now();
    const timeoutMs = modelName === PRIMARY_MODEL ? PRIMARY_TIMEOUT_MS : FALLBACK_TIMEOUT_MS;
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: modelName,
          contents: `${context ? `Context: ${context}\n\n` : ''}User request: ${prompt.trim()}`,
          config: buildConfig(modelName, systemInstruction),
        }),
        timeoutMs,
        modelName
      );

      return res.json({ reply: response.text || '', model: modelName });
    } catch (err: any) {
      lastError = err;
      const elapsed = Date.now() - t0;
      const classified = classifyGeminiError(err);
      attemptNotes.push(`${modelName}: ${classified.code} (${elapsed}ms)`);
      console.warn(`[Matrix AI Quick] ${modelName} failed in ${elapsed}ms:`, err?.message || err);
      if (!classified.retryable) {
        return res.status(classified.status).json({
          error: classified.message,
          code: classified.code,
          attempts: attemptNotes,
        });
      }
    }
  }

  const finalErr = classifyGeminiError(lastError);
  return res.status(finalErr.status).json({
    error: finalErr.message,
    code: finalErr.code,
    attempts: attemptNotes,
  });
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static('dist'));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve('dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Aetheris OS] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
