/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

// Ensure Gemini Client is initialized safely
let ai: GoogleGenAI | null = null;
const apiKey = process.env.GEMINI_API_KEY;

if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const app = express();
const PORT = 3000;

app.use(express.json());

// API Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// AI Summarization
app.post('/api/ai/summarize', async (req, res) => {
  const { fileName, content } = req.body;
  if (!content) {
    return res.status(400).json({ error: 'Content is required' });
  }

  if (!ai) {
    // Elegant fallback if API key is not yet set up
    return res.json({
      summary: `[Demo Mode - Simulated Summary for ${fileName}]
This document contains detailed configurations and outlines for our cloud deployment. It establishes core monitoring threshold values (CPU at 85%, memory limits) and sets up automated backup scripting using cron jobs. The configuration specifies syncing key server directories (like /var/log/nginx and SQL dumps) using the OmniDrive Client CLI for encrypted storage at rest.`,
      fallback: true
    });
  }

  try {
    const prompt = `Summarize the following document content concisely. The document is named "${fileName}". Provide 3 bullet points of the key takeaways and a brief one-sentence overall insight. Use clean, human-like language suitable for an IT dashboard:
    
    ${content}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    res.json({ summary: response.text });
  } catch (error: any) {
    console.error('Gemini Summarize Error:', error);
    res.status(500).json({ error: error.message || 'AI generation failed' });
  }
});

// AI Content Generation (e.g. custom configs or scripts)
app.post('/api/ai/generate', async (req, res) => {
  const { prompt, context } = req.body;
  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  if (!ai) {
    return res.json({
      generated: `#!/bin/bash
# Simulated bash script generated for: ${prompt}
# Context: ${context || 'General system scripting'}

echo "Initializing custom automated service..."
LOG_FILE="/var/log/omnidrive_custom_service.log"

# Define task loop
while true; do
  CPU_USAGE=$(top -bn1 | grep "Cpu(s)" | sed "s/.*, *\\([0-9.]*\\)%* id.*/\\1/" | awk '{print 100 - $1}')
  echo "$(date +'%Y-%m-%d %H:%M:%S') - Current CPU load: \${CPU_USAGE}%" >> "$LOG_FILE"
  
  if (( \$(echo "\$CPU_USAGE > 85.0" | bc -l) )); then
    echo "CRITICAL: High CPU load detected! Triggering OmniDrive backup..." >> "$LOG_FILE"
    # Execute backup CLI
    omnidrive-cli sync --local="/var/log/nginx/access.log" --remote="/Backup/NginxLogs/"
  fi
  sleep 60
done`,
      fallback: true
    });
  }

  try {
    const systemPrompt = `You are an expert system administrator and software engineer assisting a developer with cloud storage and server monitoring dashboards. Generate the requested code, configuration file, or documentation precisely as requested. Keep explanations short and code comments detailed. Context: ${context || 'None'}`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction: systemPrompt,
      },
    });

    res.json({ generated: response.text });
  } catch (error: any) {
    console.error('Gemini Generate Error:', error);
    res.status(500).json({ error: error.message || 'AI generation failed' });
  }
});

// AI Insights
app.post('/api/ai/insights', async (req, res) => {
  const { fileName, content } = req.body;
  if (!content) {
    return res.status(400).json({ error: 'Content is required' });
  }

  if (!ai) {
    return res.json({
      insights: `⚡ **File Security & Integrity Rating:** A+ (Excellent)
🔒 **Encryption Status:** Encrypted with AES-256 at rest.
🛡️ **Ransomware Threat Level:** Low (No malicious patterns or obfuscated scripts found).
📋 **Suggested Action:** This configuration references a developer API token. Ensure this file is placed in a PIN-protected **Personal Vault** rather than the general shared directory to restrict team access.`,
      fallback: true
    });
  }

  try {
    const prompt = `Analyze this file's contents for insights. File name: "${fileName}". Provide brief assessments covering:
    1. Security & Compliance (e.g. check for hardcoded secrets, appropriate sharing).
    2. File Health/Vulnerability (e.g. check for potential issues or errors).
    3. Suggested optimal folder destination (e.g. Vault, General, Team Documents).
    Format the response nicely in markdown using bold headers and clean styling. Content:
    
    ${content}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    res.json({ insights: response.text });
  } catch (error: any) {
    console.error('Gemini Insights Error:', error);
    res.status(500).json({ error: error.message || 'AI generation failed' });
  }
});

// AI Intelligent Semantic Search
app.post('/api/ai/search', async (req, res) => {
  const { query, files } = req.body;
  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }

  if (!ai) {
    // Simple filter search for demo fallback
    const filtered = (files || []).filter((f: any) => 
      f.name.toLowerCase().includes(query.toLowerCase()) || 
      (f.content && f.content.toLowerCase().includes(query.toLowerCase()))
    );
    return res.json({
      results: filtered.map((f: any) => ({
        id: f.id,
        name: f.name,
        relevance: 'High',
        snippet: f.content ? f.content.substring(0, 150) + '...' : 'Folder or metadata match'
      })),
      aiSummary: `Found ${filtered.length} matching files. In Demo Mode, basic text pattern matching was used.`,
      fallback: true
    });
  }

  try {
    const searchPrompt = `Given the search query: "${query}"
    And the following files database representation:
    ${JSON.stringify((files || []).map((f: any) => ({ id: f.id, name: f.name, type: f.type, content: f.content || '' })))}
    
    Please evaluate which files are semantically relevant to the search query. Return a JSON array of the matching files. For each matching file, include:
    - id
    - name
    - relevance: "High" | "Medium" | "Low"
    - snippet: a 1-2 sentence excerpt showing where the match lies, or why it matches.
    Also, write a 1-sentence brief AI explanation summarizing the matching files.
    
    Response must be a valid JSON matching this schema:
    {
      "results": [
        { "id": "string", "name": "string", "relevance": "string", "snippet": "string" }
      ],
      "aiSummary": "string"
    }`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: searchPrompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    try {
      const parsed = JSON.parse(response.text || '{}');
      res.json(parsed);
    } catch {
      res.json({
        results: [],
        aiSummary: 'Failed to parse AI response. Showing empty results.'
      });
    }
  } catch (error: any) {
    console.error('Gemini Search Error:', error);
    res.status(500).json({ error: error.message || 'AI search failed' });
  }
});

// Vite middleware and asset serving
async function startServer() {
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
    console.log(`[OmniDrive Backend] Server running on http://localhost:${PORT}`);
  });
}

startServer();
