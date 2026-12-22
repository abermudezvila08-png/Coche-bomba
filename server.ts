import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Falta configurar GEMINI_API_KEY en el servidor.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Se alcanzó el límite temporal de solicitudes de la IA. Intenta de nuevo en unos segundos.',
    };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'La clave de IA no es válida o no tiene permisos. Verifica tu configuración en Settings > Secrets.',
    };
  }
  return { status: 502, message: `Error al consultar la IA: ${raw.slice(0, 180)}` };
}

function sanitizeSvgMarkup(raw: string): string {
  const match = raw.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) {
    throw new Error('La IA no devolvió un SVG válido. Intenta describir el icono con más detalle.');
  }
  let svg = match[0];
  // Remove any active scripting or external references
  svg = svg.replace(/<script[\s\S]*?<\/script>/gi, '');
  svg = svg.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '');
  svg = svg.replace(/<iframe[\s\S]*?<\/iframe>/gi, '');
  svg = svg.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  svg = svg.replace(/(?:xlink:)?href\s*=\s*(?:"\s*(?:javascript:|https?:|data:)[^"]*"|'\s*(?:javascript:|https?:|data:)[^']*')/gi, '');
  svg = svg.replace(/url\(\s*['"]?https?:[^)]+\)/gi, 'none');

  if (!/xmlns\s*=/i.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (!/viewBox\s*=/i.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg viewBox="0 0 100 100"');
  }
  return svg;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// 1. Analyze & generate structured product design + marketing improvements
app.post('/api/ai/analyze-product', async (req, res) => {
  try {
    const body = req.body as {
      appName?: string;
      category?: string;
      description?: string;
      priceLabel?: string;
      trialDays?: number;
      currentVariant?: string;
      goal?: string;
    };

    const appName = String(body.appName || '').trim();
    if (!appName) {
      res.status(400).json({ error: 'Debes indicar el nombre de la aplicación.' });
      return;
    }

    const ai = getGeminiClient();
    const prompt = [
      `Analiza esta aplicación y propón mejoras concretas de diseño, producto, precio y marketing en español:`,
      `- Nombre: ${appName}`,
      `- Categoría: ${String(body.category || 'Utilidad')}`,
      `- Descripción actual: ${String(body.description || 'Sin descripción')}`,
      `- Precio actual: ${String(body.priceLabel || '$10 USD licencia')}`,
      `- Prueba configurada: ${Number(body.trialDays || 7)} días`,
      `- Variante visual actual: ${String(body.currentVariant || 'auto')}`,
      body.goal ? `- Objetivo prioritario del creador: ${String(body.goal).trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      store: false,
      system_instruction:
        'Eres un director de producto, diseño UX y marketing digital senior. Responde siempre en español claro, directo y accionable. Propón colores hexadecimales con excelente contraste sobre fondo oscuro (#09090B). Para recommendedVariant usa únicamente uno de: auto, avion, flores, animal, capsula. Para recommendedTrialDays usa 3, 7 o 30.',
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string', description: 'Titular corto de propuesta de valor.' },
            improvedDescription: { type: 'string', description: 'Descripción clara de 1-2 frases para la ficha de la app.' },
            recommendedPrice: { type: 'string', description: 'Etiqueta de precio sugerida, ej. $14 USD pago único.' },
            recommendedTrialDays: { type: 'integer', description: 'Debe ser 3, 7 o 30.' },
            recommendedMarginPct: { type: 'integer', description: 'Porcentaje recomendado para distribuidores entre 15 y 50.' },
            recommendedVariant: { type: 'string', description: 'auto, avion, flores, animal o capsula.' },
            recommendedAccentHex: { type: 'string', description: 'Color hexadecimal #RRGGBB de acento.' },
            paletteRationale: { type: 'string', description: 'Por qué esa variante visual y color encajan con el producto.' },
            whatsappCopy: { type: 'string', description: 'Texto atractivo y breve para compartir por WhatsApp.' },
            improvements: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  area: { type: 'string', description: 'Diseño, UX, Conversión, Producto o Retención.' },
                  title: { type: 'string', description: 'Nombre corto de la mejora.' },
                  detail: { type: 'string', description: 'Acción concreta realizable.' },
                  impact: { type: 'string', description: 'Alto o Medio.' },
                },
                required: ['area', 'title', 'detail', 'impact'],
              },
            },
          },
          required: [
            'headline',
            'improvedDescription',
            'recommendedPrice',
            'recommendedTrialDays',
            'recommendedMarginPct',
            'recommendedVariant',
            'recommendedAccentHex',
            'paletteRationale',
            'whatsappCopy',
            'improvements',
          ],
        },
      },
    });

    const jsonText = interaction.output_text?.trim();
    if (!jsonText) {
      res.status(502).json({ error: 'La IA no devolvió recomendaciones. Intenta de nuevo.' });
      return;
    }

    const parsed = JSON.parse(jsonText);
    res.json(parsed);
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 2. Design a safe vector SVG app icon emblem
app.post('/api/ai/design-icon', async (req, res) => {
  try {
    const body = req.body as {
      appName?: string;
      category?: string;
      accentHex?: string;
      stylePrompt?: string;
    };
    const appName = String(body.appName || '').trim();
    const stylePrompt = String(body.stylePrompt || '').trim();
    if (!appName || !stylePrompt) {
      res.status(400).json({ error: 'Indica el nombre de la app y la idea visual para el icono.' });
      return;
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'Eres un diseñador de iconos vectoriales minimalistas y de lujo. Devuelve EXCLUSIVAMENTE un único elemento <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">...</svg> sin texto adicional ni bloques markdown. El fondo debe ser un cuadrado completo oscuro (#0B0B0F o degradado profundo), con un emblema geométrico centrado nítido, equilibrado y con buen contraste (sin imágenes externas, sin scripts, sin enlaces, sin fuentes externas). Usa formas limpias: rect, circle, path, polygon, line, linearGradient, radialGradient.',
      generation_config: { thinking_level: 'low' },
      input: [
        `Diseña un icono cuadrado (viewBox="0 0 100 100") para la aplicación "${appName}" (${String(body.category || 'Utilidad')}).`,
        `Color de acento preferido: ${String(body.accentHex || '#E5A93C')}.`,
        `Estilo solicitado: ${stylePrompt}.`,
        'Mantén el diseño legible incluso a tamaño pequeño (40px).',
      ].join('\n'),
    });

    const raw = interaction.output_text || '';
    const cleanSvg = sanitizeSvgMarkup(raw);
    const dataUrl = `data:image/svg+xml;base64,${Buffer.from(cleanSvg, 'utf-8').toString('base64')}`;
    res.json({ dataUrl, svgPreviewBytes: cleanSvg.length });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 3. Stateless multi-turn product design & UX consultant
app.post('/api/ai/consult', async (req, res) => {
  try {
    const body = req.body as {
      appContext?: {
        name?: string;
        category?: string;
        description?: string;
        priceLabel?: string;
        trialDays?: number;
      };
      messages?: Array<{ role: 'user' | 'assistant'; text: string }>;
    };

    const messages = Array.isArray(body.messages) ? body.messages : [];
    const lastUser = messages[messages.length - 1];
    if (!lastUser || !lastUser.text?.trim()) {
      res.status(400).json({ error: 'Escribe una pregunta para el consultor de diseño.' });
      return;
    }

    const ai = getGeminiClient();
    const ctx = body.appContext || {};
    const sys = [
      'Eres un consultor experto en diseño de productos digitales, experiencia de usuario (UX), monetización con pruebas limitadas y marketing visual.',
      'Responde siempre en español natural, conciso y práctico (máximo 180 palabras por respuesta salvo que pidan un desglose largo).',
      ctx.name
        ? `Contexto del producto actual: ${ctx.name} | Categoría: ${ctx.category || 'General'} | Precio: ${ctx.priceLabel || 'N/A'} | Prueba: ${ctx.trialDays || 7} días | Descripción: ${ctx.description || ''}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const transcript = messages
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Usuario' : 'Consultor'}: ${m.text.trim()}`)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: transcript,
      system_instruction: sys,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'No se obtuvo respuesta de la IA.' });
      return;
    }
    res.json({ reply });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AutoReveal server running on http://localhost:${PORT}`);
  });
}

void startServer();
