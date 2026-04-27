import express from 'express';
import cors from 'cors';
import taskRoutes from './routes/tasks';

const app = express();
const PORT = 3000;

app.use(cors({ origin: true }));
app.use(express.json());

app.use('/tasks', taskRoutes);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`API on http://localhost:${PORT} and http://127.0.0.1:${PORT}`);
});
