import crypto from 'node:crypto';

export const COLUMNS = ['To Do', 'In Progress', 'Done'];
const VALID_PRIORITIES = new Set(['low', 'medium', 'high']);

export function createDefaultTasks() {
  const now = new Date().toISOString();
  return [
    {
      id: crypto.randomUUID(),
      title: 'Design landing page',
      description: 'Create wireframes and mockups for the new landing page',
      status: 'To Do',
      priority: 'high',
      tags: ['design', 'UI'],
      deadline: '',
      createdAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'Set up project repo',
      description: 'Initialize Git repository and set up CI/CD pipeline',
      status: 'In Progress',
      priority: 'medium',
      tags: ['devops'],
      deadline: '',
      createdAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'Write README',
      description: 'Add project documentation and contribution guidelines',
      status: 'Done',
      priority: 'low',
      tags: ['docs'],
      deadline: '',
      createdAt: now,
    },
  ];
}

function normalizeTags(tags) {
  if (Array.isArray(tags)) {
    return tags.map((tag) => String(tag).trim()).filter(Boolean);
  }
  if (typeof tags === 'string') {
    return tags.split(',').map((tag) => tag.trim()).filter(Boolean);
  }
  return [];
}

function normalizeTaskInput(input, existing = null) {
  const titleSource = input.title !== undefined ? input.title : existing?.title;
  const title = typeof titleSource === 'string' ? titleSource.trim() : '';
  if (!title) {
    return { error: 'Task title is required.' };
  }

  const statusCandidate = input.status !== undefined ? input.status : existing?.status || 'To Do';
  if (!COLUMNS.includes(statusCandidate)) {
    return { error: `Status must be one of: ${COLUMNS.join(', ')}.` };
  }

  const priorityCandidate = input.priority !== undefined ? input.priority : existing?.priority || 'medium';
  if (!VALID_PRIORITIES.has(priorityCandidate)) {
    return { error: 'Priority must be one of: low, medium, high.' };
  }

  const description =
    input.description !== undefined
      ? String(input.description)
      : existing?.description || '';

  const tags =
    input.tags !== undefined
      ? normalizeTags(input.tags)
      : Array.isArray(existing?.tags)
        ? existing.tags
        : [];

  const deadline =
    input.deadline !== undefined
      ? String(input.deadline || '')
      : existing?.deadline || '';

  const id =
    existing?.id ||
    (typeof input.id === 'string' && input.id.trim() ? input.id.trim() : crypto.randomUUID());

  const createdAt = existing?.createdAt || input.createdAt || new Date().toISOString();

  return {
    task: {
      id,
      title,
      description,
      status: statusCandidate,
      priority: priorityCandidate,
      tags,
      deadline,
      createdAt,
      updatedAt: new Date().toISOString(),
    },
  };
}

async function loadOrSeedTasks(storage) {
  const stored = await storage.readTasks();
  if (Array.isArray(stored)) {
    return stored;
  }
  const seeded = createDefaultTasks();
  await storage.writeTasks(seeded);
  return seeded;
}

export function createJsonResponse(payload, status = 200) {
  return {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(payload),
  };
}

/**
 * Storage-agnostic REST router for TaskFlow Kanban backend.
 * Shared by the standalone Node server and the Netlify Function.
 */
export async function handleApiRequest({ method, pathname, body = {} }, storage) {
  const normalizedMethod = String(method || 'GET').toUpperCase();
  const normalizedPath = pathname.length > 1 && pathname.endsWith('/')
    ? pathname.slice(0, -1)
    : pathname;

  if (normalizedMethod === 'GET' && (normalizedPath === '/api' || normalizedPath === '/')) {
    return createJsonResponse({
      success: true,
      name: 'TaskFlow Kanban API',
      version: '1.0.0',
      storage: storage.name,
      endpoints: {
        health: '/api/health',
        listTasks: 'GET /api/tasks',
        createTask: 'POST /api/tasks',
        getTask: 'GET /api/tasks/:id',
        updateTask: 'PUT /api/tasks/:id',
        deleteTask: 'DELETE /api/tasks/:id',
        reorderTasks: 'PUT /api/tasks/reorder',
      },
    });
  }

  if (normalizedMethod === 'GET' && normalizedPath === '/api/health') {
    const tasks = await loadOrSeedTasks(storage);
    return createJsonResponse({
      success: true,
      status: 'ok',
      storage: storage.name,
      taskCount: tasks.length,
      timestamp: new Date().toISOString(),
    });
  }

  if (normalizedMethod === 'GET' && normalizedPath === '/api/tasks') {
    const tasks = await loadOrSeedTasks(storage);
    return createJsonResponse({
      success: true,
      columns: COLUMNS,
      tasks,
    });
  }

  if (normalizedMethod === 'POST' && normalizedPath === '/api/tasks') {
    const { task, error } = normalizeTaskInput(body || {});
    if (error) {
      return createJsonResponse({ success: false, error }, 400);
    }
    const tasks = await loadOrSeedTasks(storage);
    if (tasks.some((item) => item.id === task.id)) {
      return createJsonResponse({ success: false, error: 'Task with this id already exists.' }, 409);
    }
    const updatedTasks = [...tasks, task];
    await storage.writeTasks(updatedTasks);
    return createJsonResponse({ success: true, task, tasks: updatedTasks }, 201);
  }

  if (
    (normalizedMethod === 'PUT' || normalizedMethod === 'PATCH') &&
    normalizedPath === '/api/tasks/reorder'
  ) {
    const incoming = body?.tasks;
    if (!Array.isArray(incoming)) {
      return createJsonResponse({ success: false, error: 'Request body must include a tasks array.' }, 400);
    }

    const existingTasks = await loadOrSeedTasks(storage);
    const existingById = new Map(existingTasks.map((t) => [t.id, t]));
    const normalizedList = [];

    for (const item of incoming) {
      if (!item || typeof item !== 'object') {
        return createJsonResponse({ success: false, error: 'Each task entry must be an object.' }, 400);
      }
      const existing = item.id ? existingById.get(item.id) : null;
      const { task, error } = normalizeTaskInput(item, existing);
      if (error) {
        return createJsonResponse({ success: false, error }, 400);
      }
      normalizedList.push(task);
    }

    await storage.writeTasks(normalizedList);
    return createJsonResponse({ success: true, tasks: normalizedList });
  }

  const taskMatch = normalizedPath.match(/^\/api\/tasks\/([^/]+)$/);
  if (taskMatch) {
    const taskId = decodeURIComponent(taskMatch[1]);
    const tasks = await loadOrSeedTasks(storage);
    const index = tasks.findIndex((item) => item.id === taskId);

    if (index === -1) {
      return createJsonResponse({ success: false, error: `Task ${taskId} not found.` }, 404);
    }

    if (normalizedMethod === 'GET') {
      return createJsonResponse({ success: true, task: tasks[index] });
    }

    if (normalizedMethod === 'PUT' || normalizedMethod === 'PATCH') {
      const { task, error } = normalizeTaskInput(body || {}, tasks[index]);
      if (error) {
        return createJsonResponse({ success: false, error }, 400);
      }
      const updatedTasks = tasks.map((item, idx) => (idx === index ? task : item));
      await storage.writeTasks(updatedTasks);
      return createJsonResponse({ success: true, task, tasks: updatedTasks });
    }

    if (normalizedMethod === 'DELETE') {
      const updatedTasks = tasks.filter((item) => item.id !== taskId);
      await storage.writeTasks(updatedTasks);
      return createJsonResponse({ success: true, deletedId: taskId, tasks: updatedTasks });
    }
  }

  return createJsonResponse(
    { success: false, error: `Route ${normalizedMethod} ${normalizedPath} not found.` },
    404
  );
}
