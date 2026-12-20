import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createFileStorage } from './fileStorage.js';
import { createJsonResponse, handleApiRequest } from './taskService.js';

const MAX_BODY_BYTES = 1024 * 1024;

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request payload exceeds 1 MB limit.'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON request body.'), { statusCode: 400 }));
      }
    });

    req.on('error', reject);
  });
}

export function createServer({ storage = createFileStorage() } = {}) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      });
      res.end();
      return;
    }

    try {
      const hasBody = req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH';
      const body = hasBody ? await readJsonBody(req) : {};
      const result = await handleApiRequest(
        { method: req.method, pathname: url.pathname, body },
        storage
      );

      res.writeHead(result.status, {
        ...result.headers,
        'Access-Control-Allow-Origin': '*',
      });
      res.end(result.body);
    } catch (err) {
      const failure = createJsonResponse(
        { success: false, error: err.message || 'Internal server error.' },
        err.statusCode || 500
      );
      res.writeHead(failure.status, {
        ...failure.headers,
        'Access-Control-Allow-Origin': '*',
      });
      res.end(failure.body);
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const PORT = Number(process.env.PORT) || 5000;
  const server = createServer();
  server.listen(PORT, () => {
    console.log(`TaskFlow Kanban API listening on http://localhost:${PORT}/api`);
  });
}
