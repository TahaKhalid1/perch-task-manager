# Perch Task Manager — Complete Interview Guide

> Everything you need to understand, explain, and defend every decision in this project.

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [How to Run the App](#2-how-to-run-the-app)
3. [Project Folder Structure](#3-project-folder-structure)
4. [Backend — Deep Dive](#4-backend--deep-dive)
5. [Frontend — Deep Dive](#5-frontend--deep-dive)
6. [Data Flow — How It All Connects](#6-data-flow--how-it-all-connects)
7. [API Reference](#7-api-reference)
8. [Key Concepts to Explain in Interview](#8-key-concepts-to-explain-in-interview)
9. [Design Decisions & Trade-offs](#9-design-decisions--trade-offs)
10. [Common Interview Questions & Answers](#10-common-interview-questions--answers)

---

## 1. Project Overview

This is a **full-stack Task Manager** app. The user can:
- **Add** tasks with a title and description
- **View** all tasks in a clean list
- **Toggle** tasks between Pending and Completed
- **Delete** tasks

**Tech Stack:**
| Layer     | Technology                |
|-----------|---------------------------|
| Frontend  | Angular 19 (Standalone)   |
| Backend   | Express.js + TypeScript   |
| Storage   | In-memory array (no DB)   |
| Styling   | SCSS with CSS variables   |

---

## 2. How to Run the App

### Step 1 — Start the Backend

```bash
cd backend
npm install
npm run dev
```

The API starts on → **http://localhost:3000**
You'll see: `API running on http://localhost:3000`

### Step 2 — Start the Frontend (new terminal)

```bash
cd frontend
npm install
ng serve --open
```

The Angular app starts on → **http://localhost:4200**
Your browser opens automatically.

> Both must be running at the same time for the app to work.

---

## 3. Project Folder Structure

```
MUHAMMAD-PERCH/
│
├── backend/
│   ├── src/
│   │   ├── index.ts              ← Entry point. Creates Express server
│   │   ├── routes/
│   │   │   └── tasks.ts          ← All 4 task endpoints live here
│   │   └── types/
│   │       └── task.ts           ← TypeScript type definitions
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   └── src/
│       ├── index.html            ← Single HTML shell
│       ├── main.ts               ← Angular bootstrap entry
│       ├── styles.scss           ← Global styles & CSS variables
│       └── app/
│           ├── app.ts            ← Root component (orchestrator)
│           ├── app.html          ← Root template (layout + header)
│           ├── app.scss          ← Root styles (header, layout, progress bar)
│           ├── app.config.ts     ← Angular providers (HttpClient)
│           ├── models/
│           │   └── task.model.ts ← TypeScript Task interface
│           ├── services/
│           │   └── task.service.ts ← All HTTP calls to the API
│           └── components/
│               ├── task-form/    ← The "Add Task" form
│               └── task-list/    ← The list of task cards
│
└── GUIDE.md                      ← This file
```

---

## 4. Backend — Deep Dive

### `src/types/task.ts` — What is a Task?

```typescript
export interface Task {
  id: string;           // Unique ID (UUID v4)
  title: string;        // Short name of the task
  description: string;  // Full details
  completed: boolean;   // false = pending, true = done
  createdAt: Date;      // When it was created
}
```

**Why an interface?** TypeScript interfaces define the shape of data. They give us autocomplete, type safety, and prevent bugs at compile time — not runtime. No actual code is generated; it's purely a contract.

---

### `src/index.ts` — The Server Setup

```typescript
import express from 'express';
import cors from 'cors';
import taskRoutes from './routes/tasks';

const app = express();
const PORT = 3000;

app.use(cors());             // Allow requests from Angular (port 4200)
app.use(express.json());     // Parse JSON request bodies

app.use('/tasks', taskRoutes); // Mount all task routes under /tasks

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});
```

**Why `cors()`?** The Angular app runs on port 4200 and makes requests to port 3000. Browsers block this by default (CORS policy). Adding `cors()` middleware tells the browser: "This server allows cross-origin requests."

**Why `express.json()`?** When Angular sends a POST request with a JSON body, Express needs middleware to parse it into `req.body`. Without this, `req.body` would be `undefined`.

---

### `src/routes/tasks.ts` — The 4 Endpoints

#### WHERE the data lives

```typescript
const tasks: Task[] = [];
```

A plain JavaScript array in memory. Every task is pushed into or spliced from this array. It resets when the server restarts — perfectly fine for a demo or prototype.

---

#### POST /tasks — Create a Task

```typescript
router.post('/', (req, res) => {
  const { title, description } = req.body;

  // Validation — reject bad input early
  if (!title || title.trim() === '') {
    return res.status(400).json({ error: 'Title is required.' });
  }
  if (!description || description.trim() === '') {
    return res.status(400).json({ error: 'Description is required.' });
  }

  const newTask: Task = {
    id: uuidv4(),             // generate a unique ID
    title: title.trim(),
    description: description.trim(),
    completed: false,         // always starts as pending
    createdAt: new Date(),
  };

  tasks.push(newTask);
  return res.status(201).json(newTask); // 201 = "Created"
});
```

**Why 201 and not 200?** HTTP 201 specifically means "resource was created". 200 means "OK" but is generic. Using the right status code makes the API self-documenting.

**Why `uuidv4()`?** Using an auto-incrementing number (1, 2, 3…) is fragile in real apps. UUIDs are globally unique, collision-resistant, and safe for distributed systems.

---

#### GET /tasks — Retrieve All Tasks

```typescript
router.get('/', (_req, res) => {
  return res.json(tasks);
});
```

Simple — returns the full array. The `_req` underscore prefix is a TypeScript convention meaning "I know this parameter exists but I'm intentionally not using it."

---

#### PATCH /tasks/:id — Set Completed Status

The body must be JSON: `{ "completed": true }` or `{ "completed": false }`. The server **sets** that field. This avoids the old "toggle" behavior, where a duplicate request (or a race) could flip the *wrong* task or flip twice.

**Why PATCH and not PUT?** PUT replaces the entire resource. PATCH updates part of it. We only change `completed`, so PATCH is correct.

---

#### DELETE /tasks/:id — Delete a Task

```typescript
router.delete('/:id', (req, res) => {
  const index = tasks.findIndex((t) => t.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Task not found.' });
  }

  tasks.splice(index, 1);
  return res.status(204).send(); // 204 = "No Content"
});
```

**Why 204?** When you delete something, there's nothing to return. HTTP 204 means "success, but no response body." Sending an empty 200 is technically wrong.

**Why `findIndex` + `splice`?** `findIndex` gives the position in the array. `splice(index, 1)` removes exactly 1 element at that position. This is the standard way to remove an item from a JavaScript array by index.

---

## 5. Frontend — Deep Dive

### `app.config.ts` — Providers

```typescript
import { provideHttpClient } from '@angular/common/http';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),   // ← This enables HttpClient everywhere
  ],
};
```

**Why here?** In modern Angular (v17+), you configure the application in `app.config.ts` instead of an `AppModule`. This is the "standalone" approach — leaner and simpler. `provideHttpClient()` registers Angular's HTTP system so any service can inject `HttpClient`.

---

### `models/task.model.ts` — Frontend Type

```typescript
export interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  createdAt: Date;
}
```

**Why duplicate the backend type?** Frontend and backend are separate codebases. The frontend needs its own type so TypeScript can validate HTTP responses and give autocomplete in templates. In a larger project you'd share types via an npm package or monorepo.

---

### `services/task.service.ts` — The HTTP Layer

```typescript
@Injectable({ providedIn: 'root' })
export class TaskService {
  private apiUrl = 'http://localhost:3000/tasks';

  constructor(private http: HttpClient) {}

  getTasks(): Observable<Task[]> { ... }
  createTask(...): Observable<Task> { ... }
  setTaskCompleted(id, completed): Observable<Task> { ... }  // sends { completed }
  deleteTask(id): Observable<void> { ... }
}
```

**Why a service?** Services in Angular are singletons — one instance shared across the whole app. Putting HTTP logic in a service means:
- Components stay clean (no HTTP code in them)
- You can reuse the same method from any component
- Easy to test or swap the implementation later

**Why `providedIn: 'root'`?** This registers the service in the root injector, making it a singleton automatically. You don't need to add it to any `providers` array manually.

**Why `Observable`?** Angular's `HttpClient` returns RxJS Observables. An Observable is like a stream — it emits values asynchronously. The component subscribes to it and reacts when data arrives.

---

### `components/task-form/` — The Add Task Form

**task-form.ts**
```typescript
export class TaskFormComponent {
  @Output() taskAdded = new EventEmitter<{ title: string; description: string }>();

  title = '';
  description = '';
  error = '';

  submit() {
    if (!this.title.trim() || !this.description.trim()) {
      this.error = 'Both title and description are required.';
      return;
    }
    this.taskAdded.emit({ title: this.title.trim(), description: this.description.trim() });
    this.title = '';
    this.description = '';
    this.error = '';
  }
}
```

**Why `@Output` + `EventEmitter`?** The form doesn't talk to the API directly. It emits an event upward to the parent (`App`). The parent then calls the service. This keeps components loosely coupled — the form doesn't care how tasks are saved.

**Why validate on the frontend too?** The backend also validates. But frontend validation gives instant feedback without a network round-trip, making the UX faster and smoother.

**`[(ngModel)]`** is Angular's two-way data binding. When the user types in the input, `title` updates. When `title` changes in code, the input updates. The `=` is a shorthand for both `[ngModel]` (binding) and `(ngModelChange)` (event) combined.

---

### `components/task-list/` — The Task Cards

**task-list.ts**
```typescript
export class TaskListComponent {
  @Input() tasks: Task[] = [];
  @Output() toggle = new EventEmitter<string>();
  @Output() delete = new EventEmitter<string>();
}
```

**Why `@Input`?** The parent (`App`) owns the tasks array. It passes it down to `TaskList` as an input. The child never fetches its own data — it only displays what the parent gives it.

**Why emit toggle/delete instead of calling the service directly?** Same principle as the form — loose coupling. The list component is a "dumb" / "presentational" component. It shows data and fires events. The parent ("smart" / "container" component) decides what to do.

---

### `app.ts` — The Orchestrator (Root Component)

```typescript
export class App implements OnInit {
  tasks: Task[] = [];

  constructor(private taskService: TaskService) {}

  ngOnInit() { this.loadTasks(); }

  loadTasks() {
    this.taskService.getTasks().subscribe((tasks) => (this.tasks = tasks));
  }

  get completedCount() { return this.tasks.filter(t => t.completed).length; }
  get pendingCount()   { return this.tasks.filter(t => !t.completed).length; }
  get progressPercent() {
    if (this.tasks.length === 0) return 0;
    return Math.round((this.completedCount / this.tasks.length) * 100);
  }

  onTaskAdded(data) { this.taskService.createTask(...).subscribe(() => this.loadTasks()); }
  onToggle(id) {
    const t = this.tasks.find((x) => x.id === id);
    if (!t) return;
    this.taskService.setTaskCompleted(id, !t.completed).subscribe(() => this.loadTasks());
  }
  onDelete(id)      { this.taskService.deleteTask(id).subscribe(() => this.loadTasks()); }
}
```

**Why `ngOnInit` and not the constructor?** The constructor runs before Angular sets up bindings and inputs. `ngOnInit` is the Angular lifecycle hook that runs after the component is fully initialized — the safe place to fetch data.

**Why reload after every action?** Calling `loadTasks()` after every mutation re-syncs the UI with the server. Simple, correct, and guarantees consistency. In a production app you might optimistically update the local array for speed, then confirm from the server.

**Why `get` (computed properties)?** `completedCount`, `pendingCount`, and `progressPercent` are derived from `tasks`. Using JavaScript getters means they're always recalculated from the latest data — no risk of them going stale.

---

## 6. Data Flow — How It All Connects

```
USER ACTION (e.g. clicks "Add Task")
        │
        ▼
TaskFormComponent.submit()
  → validates input
  → emits (taskAdded) event
        │
        ▼
App.onTaskAdded()  ← parent listens to the event
  → calls TaskService.createTask()
        │
        ▼
TaskService
  → HTTP POST to http://localhost:3000/tasks
        │
        ▼
Express Backend
  → validates body
  → creates Task object with UUID
  → pushes to tasks[] array
  → returns 201 + new task JSON
        │
        ▼
TaskService Observable emits the response
        │
        ▼
App.onTaskAdded() subscription runs
  → calls loadTasks()
        │
        ▼
TaskService.getTasks() → GET /tasks
        │
        ▼
App.tasks = [ ...updated array... ]
        │
        ▼
Angular detects change → re-renders TaskListComponent
        │
        ▼
USER SEES the new task in the list ✓
```

---

## 7. API Reference

Base URL: `http://localhost:3000`

| Method | Endpoint      | Body                          | Success | Error           |
|--------|---------------|-------------------------------|---------|-----------------|
| GET    | /tasks        | —                             | 200 + [ ] | —             |
| POST   | /tasks        | `{ title, description }`      | 201 + Task | 400 (validation)|
| PATCH  | /tasks/:id    | `{ completed: true \| false }` | 200 + Task | 400 / 404  |
| DELETE | /tasks/:id    | —                             | 204     | 404 (not found) |

### Example POST body
```json
{
  "title": "Fix login bug",
  "description": "Users cannot log in with Google OAuth"
}
```

### Example Task response
```json
{
  "id": "f4a3b2c1-...",
  "title": "Fix login bug",
  "description": "Users cannot log in with Google OAuth",
  "completed": false,
  "createdAt": "2026-04-27T12:00:00.000Z"
}
```

---

## 8. Key Concepts to Explain in Interview

### Angular Concepts

| Concept | What it is | Where used |
|---|---|---|
| `@Component` | Decorator that turns a class into an Angular component | Every component |
| `@Input()` | Passes data from parent → child | `task-list` receives `tasks` |
| `@Output()` + `EventEmitter` | Sends events from child → parent | `task-form` emits `taskAdded` |
| `[(ngModel)]` | Two-way data binding for form inputs | title, description fields |
| `ngOnInit` | Lifecycle hook — runs after component setup | Fetch initial tasks |
| `Observable` | Async stream of data | HTTP responses from `HttpClient` |
| `.subscribe()` | Starts listening to an Observable | All service calls in `app.ts` |
| Standalone Components | No NgModule needed — self-contained | All components in this project |
| `provideHttpClient()` | Registers HttpClient globally | `app.config.ts` |

### HTTP / REST Concepts

| Concept | Explanation |
|---|---|
| REST | Design style where each URL represents a resource and HTTP verbs define actions |
| GET | Read data — no side effects |
| POST | Create new data — sends a body |
| PATCH | Partially update a resource |
| DELETE | Remove a resource |
| 200 OK | Standard success |
| 201 Created | Success + new resource created |
| 204 No Content | Success but nothing to return |
| 400 Bad Request | Client sent invalid data |
| 404 Not Found | Resource doesn't exist |

---

## 9. Design Decisions & Trade-offs

### Why in-memory array instead of PostgreSQL?

| In-Memory | PostgreSQL |
|---|---|
| Zero setup — just run `npm run dev` | Requires Postgres installed and configured |
| Data lost on restart | Data persists forever |
| Perfect for a demo / interview | Required for production |
| Shows the concept clearly | Adds complexity |

The boilerplate supports Postgres, but for this exercise the in-memory approach demonstrates all the same patterns without the setup overhead.

---

### Why Angular Standalone (not NgModule)?

Angular 14+ introduced standalone components. They are simpler:
- No need for `NgModule` classes
- Each component declares its own imports
- Less boilerplate to explain
- This is the modern, recommended approach (Angular 17+)

---

### Why separate `TaskService` instead of HTTP calls in the component?

**Without service:**
```typescript
// Bad - HTTP mixed into component
this.http.post('http://localhost:3000/tasks', body).subscribe(...)
```

**With service:**
```typescript
// Good - clean and reusable
this.taskService.createTask(title, description).subscribe(...)
```

Benefits: Single responsibility, reusable, testable, and if the API URL changes you update it in one place.

---

### Why `@Input`/`@Output` instead of a shared service?

For a small app, passing data via Input/Output is the simplest and most readable pattern. The data ownership is clear:
- `App` owns the `tasks` array
- `TaskList` only displays it
- `TaskForm` only collects input

A shared state service (like a BehaviorSubject or NgRx) would be appropriate as the app grows in complexity.

---

## 10. Common Interview Questions & Answers

**Q: What is CORS and why did you add it?**
A: CORS (Cross-Origin Resource Sharing) is a browser security rule. When JavaScript on one domain (port 4200) tries to fetch data from another domain (port 3000), the browser blocks it by default. Adding the `cors()` middleware to Express sends HTTP headers that tell the browser it's allowed.

**Q: How would you add a database?**
A: Replace the in-memory `tasks[]` array with a database client (like `pg` for Postgres). The route handlers would become `async` functions, run SQL queries (e.g. `INSERT INTO tasks...`), and return the results. The API contracts (endpoints, request/response shapes) stay exactly the same.

**Q: How would you handle authentication?**
A: Add a middleware function that checks for a JWT token in the `Authorization` header before allowing access to the task routes. If the token is missing or invalid, return a 401 Unauthorized response.

**Q: How does Angular know when to re-render?**
A: Angular uses Change Detection. When `this.tasks = [...]` is reassigned (not mutated), Angular detects the reference change and re-renders the template. This is why we reassign `this.tasks` in `loadTasks()` instead of pushing directly.

**Q: What is an Observable vs a Promise?**
A: A Promise resolves once and is done. An Observable is a stream — it can emit multiple values over time, can be cancelled, and has powerful operators (filter, map, retry, etc.). Angular's `HttpClient` returns Observables because they fit better with reactive programming patterns.

**Q: Why use TypeScript over plain JavaScript?**
A: TypeScript adds static types, which catch errors at compile time instead of runtime. It also gives you autocomplete, easier refactoring, and makes the code self-documenting. For example, if you mistype `task.compleeted`, TypeScript will immediately flag it as an error.
