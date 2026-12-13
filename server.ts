import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '25mb' }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.post('/api/generate-mockup', async (req, res) => {
  try {
    const {
      prompt,
      imageSize = '1K',
      aspectRatio = '1:1',
      referenceImageBase64,
      referenceMimeType = 'image/png',
    } = req.body ?? {};

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ error: 'A mockup prompt is required.' });
      return;
    }

    const validSizes = ['1K', '2K', '4K'];
    const safeSize = validSizes.includes(imageSize) ? imageSize : '1K';
    const validRatios = ['1:1', '3:4', '4:3', '9:16', '16:9'];
    const safeRatio = validRatios.includes(aspectRatio) ? aspectRatio : '1:1';

    const ai = getGeminiClient();
    if (!ai) {
      res.status(403).json({
        error:
          'No billing-enabled Gemini API key is configured. Your vector SVG editor and downloads are 100% free — to use high-resolution 1K/2K/4K Pro mockup generation, attach a paid API key in Settings > Secrets.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    const parts: Array<
      | { text: string }
      | { inlineData: { data: string; mimeType: string } }
    > = [];

    if (typeof referenceImageBase64 === 'string' && referenceImageBase64.length > 0) {
      parts.push({
        inlineData: {
          data: referenceImageBase64,
          mimeType: referenceMimeType,
        },
      });
    }

    parts.push({
      text: prompt.trim(),
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: { parts },
      config: {
        imageConfig: {
          aspectRatio: safeRatio,
          imageSize: safeSize,
        },
      },
    });

    let imageUrl: string | null = null;
    let notes = '';

    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType ?? 'image/png';
        imageUrl = `data:${mime};base64,${part.inlineData.data}`;
      } else if (part.text) {
        notes += part.text;
      }
    }

    if (!imageUrl) {
      res.status(502).json({
        error: 'The model did not return an image. Please refine your prompt and try again.',
        notes,
      });
      return;
    }

    res.json({
      imageUrl,
      notes: notes.trim(),
      imageSize: safeSize,
      aspectRatio: safeRatio,
      model: 'gemini-3-pro-image-preview',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected generation error.';
    const lower = message.toLowerCase();

    if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key')) {
      res.status(403).json({
        error:
          'This high-resolution model requires a billing-enabled Gemini API key. Check or select a paid API key in Settings > Secrets. All vector SVG editing and exports remain free.',
        code: 'PERMISSION_DENIED',
      });
      return;
    }

    if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
      res.status(429).json({
        error:
          'API quota reached for this key. Upgrading to a billing-enabled key in Settings > Secrets increases quota for 1K/2K/4K generation.',
        code: 'RESOURCE_EXHAUSTED',
      });
      return;
    }

    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });

    // In middlewareMode with HMR disabled, Vite 8's /@vite/client still invokes
    // transport.connect(...) and throws "WebSocket closed without opened."
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const safeCode = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled */'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(safeCode);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CrestVector server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
