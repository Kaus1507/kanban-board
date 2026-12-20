import { getDeployStore, getStore } from '@netlify/blobs';
import { createJsonResponse, handleApiRequest } from '../../server/taskService.js';

const STORE_NAME = 'taskflow-kanban';
const TASKS_KEY = 'tasks.json';

function createBlobStorage(context) {
  const deployContext = context?.deploy?.context;
  const isNonProdPreview = Boolean(deployContext && deployContext !== 'production');
  const store = isNonProdPreview
    ? getDeployStore({ name: STORE_NAME, consistency: 'strong' })
    : getStore({ name: STORE_NAME, consistency: 'strong' });

  return {
    name: isNonProdPreview ? 'netlify-blobs-deploy' : 'netlify-blobs',
    async readTasks() {
      const parsed = await store.get(TASKS_KEY, { type: 'json' });
      return Array.isArray(parsed) ? parsed : null;
    },
    async writeTasks(tasks) {
      await store.setJSON(TASKS_KEY, tasks);
    },
  };
}

async function readJsonBody(req) {
  const text = await req.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw Object.assign(new Error('Invalid JSON request body.'), { statusCode: 400 });
  }
}

export default async (req, context) => {
  try {
    const url = new URL(req.url);
    const hasBody = req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH';
    const body = hasBody ? await readJsonBody(req) : {};

    const result = await handleApiRequest(
      { method: req.method, pathname: url.pathname, body },
      createBlobStorage(context)
    );

    return new Response(result.body, {
      status: result.status,
      headers: result.headers,
    });
  } catch (err) {
    const failure = createJsonResponse(
      { success: false, error: err.message || 'Internal server error.' },
      err.statusCode || 500
    );
    return new Response(failure.body, {
      status: failure.status,
      headers: failure.headers,
    });
  }
};

export const config = {
  path: ['/api', '/api/*'],
};
