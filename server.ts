import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '1mb' }));

interface ProductSnapshot {
  name?: string;
  category?: string;
  stock?: number;
  minStock?: number;
  unit?: string;
  cost?: number;
  price?: number;
  lot?: string;
  expiry?: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === 'your_api_key_here') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

app.post('/api/gemini/analyze', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'La clave GEMINI_API_KEY no está configurada en el servidor. Configúrala en Settings > Secrets para activar el Asistente IA.',
    });
    return;
  }

  const mode = req.body?.mode === 'info' ? 'info' : 'audit';
  const prompt = String(req.body?.prompt || '').trim().slice(0, 2000);
  if (!prompt) {
    res.status(400).json({ error: 'Debes ingresar una consulta.' });
    return;
  }

  const rawProducts: ProductSnapshot[] = Array.isArray(req.body?.products)
    ? req.body.products.slice(0, 200)
    : [];

  const systemInstruction =
    mode === 'audit'
      ? 'Eres un auditor experto de inventario para una distribuidora dental. Analiza stock, lotes y vencimientos para proponer pedidos exactos y acciones prioritarias en español claro y estructurado.'
      : 'Eres un odontólogo consultor clínico. Explica uso clínico, almacenamiento, precauciones, vencimientos y alternativas del insumo dental de forma clara y estructurada en español.';

  const userInput =
    mode === 'audit'
      ? `Consulta: "${prompt}"\n\nInventario actual:\n${
          rawProducts.length
            ? rawProducts
                .map((p) => {
                  const name = String(p.name || 'Producto').slice(0, 120);
                  const cat = String(p.category || 'General').slice(0, 60);
                  const stock = Number(p.stock) || 0;
                  const minStock = Number(p.minStock) || 0;
                  const unit = String(p.unit || 'u.').slice(0, 40);
                  const cost = Number(p.cost) || 0;
                  const price = Number(p.price) || 0;
                  const lot = String(p.lot || 'S/L').slice(0, 60);
                  const expiry = String(p.expiry || 'S/F').slice(0, 30);
                  return `- ${name} (${cat}): Stock ${stock}/${minStock} ${unit}. Costo: $${cost} | Precio: $${price}. Lote: ${lot}. Vence: ${expiry}`;
                })
                .join('\n')
            : 'Sin productos registrados.'
        }`
      : `Ficha técnica clínica del insumo dental: "${prompt}"`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: userInput,
      system_instruction: systemInstruction,
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'El asistente no devolvió contenido para esta consulta.' });
      return;
    }
    res.json({ text });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error inesperado al consultar Gemini.';
    res.status(502).json({
      error: `Error al consultar el asistente IA: ${message}`,
    });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', port: PORT },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DenticStock ERP running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
