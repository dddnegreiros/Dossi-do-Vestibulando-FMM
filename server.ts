import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Route to proxy to Google Sheets (Save Data)
  app.post('/api/save-dossie', async (req, res) => {
    try {
      const GOOGLE_SHEETS_URL = process.env.VITE_GOOGLE_SHEETS_URL;
      
      if (!GOOGLE_SHEETS_URL) {
        return res.status(500).json({ error: 'Configuração da Planilha Google (URL) não encontrada no servidor.' });
      }

      console.log('Enviando dados para Google Sheets:', JSON.stringify(req.body));

      const response = await fetch(GOOGLE_SHEETS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body),
        redirect: 'follow'
      });

      const responseText = await response.text();
      console.log('Resposta bruta do Google Sheets:', responseText);

      try {
        const result = JSON.parse(responseText);
        res.json(result);
      } catch (parseError) {
        console.error('Erro ao parsear JSON do Google Sheets:', parseError);
        res.status(502).json({ 
          error: 'A planilha retornou um formato inválido (provavelmente erro no Script).', 
          details: responseText.substring(0, 200) 
        });
      }
    } catch (error: any) {
      console.error('Erro ao salvar dados (Proxy):', error);
      res.status(500).json({ error: 'Falha ao sincronizar com a planilha.', details: error.message });
    }
  });

  // API Route to load existing data by email
  app.get('/api/load-dossie/:email', async (req, res) => {
    try {
      const { email } = req.params;
      const GOOGLE_SHEETS_URL = process.env.VITE_GOOGLE_SHEETS_URL;
      
      if (!GOOGLE_SHEETS_URL) {
        return res.status(500).json({ error: 'URL da planilha não configurada.' });
      }

      console.log(`Carregando dados para: ${email}`);

      const response = await fetch(`${GOOGLE_SHEETS_URL}?email=${email}`, {
        method: 'GET',
        redirect: 'follow'
      });
      
      const responseText = await response.text();
      
      try {
        const data = JSON.parse(responseText);
        res.json(data);
      } catch (parseError) {
        console.error('Erro ao parsear dados do Google Sheets:', parseError);
        res.status(502).json({ 
          error: 'Resposta inválida da planilha.', 
          details: responseText.substring(0, 100) 
        });
      }
    } catch (error: any) {
      console.error('Erro ao carregar dados (Proxy):', error);
      res.status(500).json({ error: 'Erro ao carregar dados salvos.', details: error.message });
    }
  });

  // Vite middleware for development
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
    console.log(`Servidor rodando em http://localhost:${PORT}`);
  });
}

startServer();
