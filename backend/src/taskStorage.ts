import fs from 'fs';
import path from 'path';
import { Task } from './types/task';

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'tasks.json');

export const tasks: Task[] = loadFromDisk();

function loadFromDisk(): Task[] {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return [];
    }
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')) as unknown;
    if (!Array.isArray(raw)) {
      return [];
    }
    return raw.map((row: any) => ({
      id: String(row.id),
      title: String(row.title),
      description: String(row.description),
      completed: row.completed === true,
      createdAt: new Date(row.createdAt),
    }));
  } catch {
    return [];
  }
}

export function persist(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const serial = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    completed: t.completed,
    createdAt: t.createdAt instanceof Date ? t.createdAt.toISOString() : t.createdAt,
  }));
  fs.writeFileSync(DATA_FILE, JSON.stringify(serial, null, 2), 'utf-8');
}
