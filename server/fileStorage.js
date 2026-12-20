import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DATA_FILE = path.join(currentDir, 'data', 'tasks.json');

/**
 * JSON-file storage adapter for local Node.js server execution.
 */
export function createFileStorage(filePath = DEFAULT_DATA_FILE) {
  return {
    name: 'json-file',
    async readTasks() {
      try {
        const raw = await fs.readFile(filePath, 'utf8');
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : null;
      } catch (err) {
        if (err.code === 'ENOENT') return null;
        throw err;
      }
    },
    async writeTasks(tasks) {
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      const tmpPath = `${filePath}.tmp`;
      await fs.writeFile(tmpPath, JSON.stringify(tasks, null, 2), 'utf8');
      await fs.rename(tmpPath, filePath);
    },
  };
}
