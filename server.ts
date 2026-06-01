import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // Initialize Gemini
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/time-travel', async (req, res) => {
    try {
      const { image, era, prompt } = req.body;

      if (!image || !era) {
        return res.status(400).json({ error: 'Image and era are required' });
      }

      // We'll use gemini-2.5-flash-image for image generation/editing
      // Note: This model is paid, but the instructions say to use it by default for image generation.
      // I should remind the user to select their API key if needed, or I can use the free tier if available.
      // Actually, the skill says: "Generate images using gemini-2.5-flash-image by default"
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: image.split(',')[1] || image, // Handle base64 with or without prefix
                mimeType: 'image/jpeg',
              },
            },
            {
              text: `Transform the person in this photo into a character from the ${era}. ${prompt || ''} The result should be a high-quality, photorealistic historical scene with this person blended in seamlessly. Keep their facial features recognizable.`,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: '1:1',
          }
        }
      });

      let generatedImageUrl = null;
      let description = '';

      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          generatedImageUrl = `data:image/png;base64,${part.inlineData.data}`;
        } else if (part.text) {
          description = part.text;
        }
      }

      if (!generatedImageUrl) {
        // Fallback or error
        return res.status(500).json({ error: 'Failed to generate image' });
      }

      res.json({ imageUrl: generatedImageUrl, description });
    } catch (error: any) {
      console.error('Time travel error:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
