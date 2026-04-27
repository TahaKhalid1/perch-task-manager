import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { CreateTaskBody, PatchTaskBody } from '../types/task';
import { tasks, persist } from '../taskStorage';

const router = Router();

router.post('/', (req: Request<{}, {}, CreateTaskBody>, res: Response) => {
  const { title, description } = req.body;

  if (!title || typeof title !== 'string' || title.trim() === '') {
    return res.status(400).json({ error: 'Title is required.' });
  }
  if (!description || typeof description !== 'string' || description.trim() === '') {
    return res.status(400).json({ error: 'Description is required.' });
  }

  const newTask = {
    id: uuidv4(),
    title: title.trim(),
    description: description.trim(),
    completed: false,
    createdAt: new Date(),
  };

  tasks.push(newTask);
  persist();
  res.set('Cache-Control', 'no-store');
  return res.status(201).json(newTask);
});

router.get('/', (_req: Request, res: Response) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  return res.json(tasks);
});

router.patch(
  '/:id',
  (req: Request<{ id: string }, unknown, Partial<PatchTaskBody>>, res: Response) => {
    const task = tasks.find((t) => t.id === req.params.id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    if (typeof req.body?.completed !== 'boolean') {
      return res
        .status(400)
        .json({ error: 'Request body must include a boolean { completed: true | false }.' });
    }

    task.completed = req.body.completed;
    persist();
    res.set('Cache-Control', 'no-store');
    return res.json(task);
  }
);

router.delete('/:id', (req: Request<{ id: string }>, res: Response) => {
  const index = tasks.findIndex((t) => t.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Task not found.' });
  }

  tasks.splice(index, 1);
  persist();
  return res.status(204).send();
});

export default router;
