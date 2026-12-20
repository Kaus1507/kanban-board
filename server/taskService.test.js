import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createFileStorage } from './fileStorage.js';
import { createServer } from './index.js';
import { handleApiRequest } from './taskService.js';

function createMemoryStorage() {
  let state = null;
  return {
    name: 'memory',
    async readTasks() {
      return state === null ? null : structuredClone(state);
    },
    async writeTasks(tasks) {
      state = structuredClone(tasks);
    },
  };
}

describe('TaskFlow Kanban REST API', () => {
  it('returns API metadata at GET /api and health at GET /api/health', async () => {
    const storage = createMemoryStorage();
    const rootRes = await handleApiRequest({ method: 'GET', pathname: '/api' }, storage);
    assert.equal(rootRes.status, 200);
    const rootBody = JSON.parse(rootRes.body);
    assert.equal(rootBody.success, true);
    assert.equal(rootBody.endpoints.listTasks, 'GET /api/tasks');

    const healthRes = await handleApiRequest({ method: 'GET', pathname: '/api/health' }, storage);
    assert.equal(healthRes.status, 200);
    const healthBody = JSON.parse(healthRes.body);
    assert.equal(healthBody.status, 'ok');
    assert.equal(healthBody.taskCount, 3);
  });

  it('seeds default tasks once and supports full CRUD + reorder', async () => {
    const storage = createMemoryStorage();

    const listRes = await handleApiRequest({ method: 'GET', pathname: '/api/tasks' }, storage);
    assert.equal(listRes.status, 200);
    const listBody = JSON.parse(listRes.body);
    assert.equal(listBody.tasks.length, 3);

    const createRes = await handleApiRequest(
      {
        method: 'POST',
        pathname: '/api/tasks',
        body: {
          title: 'Deploy Kanban backend',
          description: 'Wire REST API to Netlify Blobs',
          status: 'To Do',
          priority: 'high',
          tags: ['backend', 'netlify'],
        },
      },
      storage
    );
    assert.equal(createRes.status, 201);
    const created = JSON.parse(createRes.body);
    assert.equal(created.task.title, 'Deploy Kanban backend');
    assert.equal(created.tasks.length, 4);

    const updateRes = await handleApiRequest(
      {
        method: 'PUT',
        pathname: `/api/tasks/${created.task.id}`,
        body: { status: 'In Progress', priority: 'medium' },
      },
      storage
    );
    assert.equal(updateRes.status, 200);
    const updated = JSON.parse(updateRes.body);
    assert.equal(updated.task.status, 'In Progress');
    assert.equal(updated.task.priority, 'medium');

    const reorderedInput = [...updated.tasks].reverse();
    const reorderRes = await handleApiRequest(
      {
        method: 'PUT',
        pathname: '/api/tasks/reorder',
        body: { tasks: reorderedInput },
      },
      storage
    );
    assert.equal(reorderRes.status, 200);
    const reordered = JSON.parse(reorderRes.body);
    assert.equal(reordered.tasks[0].id, created.task.id);

    const deleteRes = await handleApiRequest(
      { method: 'DELETE', pathname: `/api/tasks/${created.task.id}` },
      storage
    );
    assert.equal(deleteRes.status, 200);
    const deleted = JSON.parse(deleteRes.body);
    assert.equal(deleted.tasks.length, 3);
  });

  it('validates bad payloads and returns 404 for missing tasks', async () => {
    const storage = createMemoryStorage();

    const invalidCreate = await handleApiRequest(
      { method: 'POST', pathname: '/api/tasks', body: { title: '   ' } },
      storage
    );
    assert.equal(invalidCreate.status, 400);

    const invalidStatus = await handleApiRequest(
      { method: 'POST', pathname: '/api/tasks', body: { title: 'Test', status: 'InvalidCol' } },
      storage
    );
    assert.equal(invalidStatus.status, 400);

    const missing = await handleApiRequest(
      { method: 'GET', pathname: '/api/tasks/nonexistent-id' },
      storage
    );
    assert.equal(missing.status, 404);
  });
});

describe('Standalone HTTP Server + File Storage', () => {
  let tempDir;
  let server;
  let baseUrl;

  before(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kanban-server-test-'));
    const storage = createFileStorage(path.join(tempDir, 'tasks.json'));
    server = createServer({ storage });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('persists tasks across HTTP requests', async () => {
    const rootResp = await fetch(`${baseUrl}/api`);
    assert.equal(rootResp.status, 200);
    const rootJson = await rootResp.json();
    assert.equal(rootJson.success, true);

    const postResp = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'HTTP integration task', priority: 'low' }),
    });
    assert.equal(postResp.status, 201);
    const postJson = await postResp.json();

    const listResp = await fetch(`${baseUrl}/api/tasks`);
    assert.equal(listResp.status, 200);
    const listJson = await listResp.json();
    assert.equal(listJson.tasks.some((t) => t.id === postJson.task.id), true);
  });
});
