import { Component, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { timeout, TimeoutError } from 'rxjs';
import { TaskService } from './services/task.service';
import { Task } from './models/task.model';
import { TaskFormComponent } from './components/task-form/task-form';
import { TaskListComponent } from './components/task-list/task-list';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, TaskFormComponent, TaskListComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  tasks: Task[] = [];
  listError = '';
  deleteTarget: { id: string; title: string } | null = null;
  private listRefreshId = 0;
  private showResyncedMessage = false;

  constructor(private taskService: TaskService) {}

  ngOnInit() {
    this.loadTasks();
  }

  loadTasks() {
    const id = ++this.listRefreshId;
    this.taskService
      .getTasks()
      .pipe(timeout(15000))
      .subscribe({
        next: (tasks) => {
          if (id !== this.listRefreshId) {
            return;
          }
          this.tasks = tasks;
          this.listError = this.showResyncedMessage
            ? 'The list was out of date — it is now in sync with the server.'
            : '';
          this.showResyncedMessage = false;
        },
        error: (err) => {
          if (id !== this.listRefreshId) {
            return;
          }
          this.showResyncedMessage = false;
          this.listError = this.formatHttpError(err);
        },
      });
  }

  onTaskCreated() {
    this.loadTasks();
  }

  get completedCount() {
    return this.tasks.filter((t) => t.completed).length;
  }

  get pendingCount() {
    return this.tasks.filter((t) => !t.completed).length;
  }

  get progressPercent() {
    if (this.tasks.length === 0) return 0;
    return Math.round((this.completedCount / this.tasks.length) * 100);
  }

  onToggle(id: string) {
    const t = this.tasks.find((x) => x.id === id);
    if (!t) return;
    const wasDone = t.completed === true;
    this.listError = '';
    this.taskService
      .setTaskCompleted(id, !wasDone)
      .pipe(timeout(15000))
      .subscribe({
        next: () => this.loadTasks(),
        error: (err) => this.onMutationError(err),
      });
  }

  onDeleteRequest(id: string) {
    const t = this.tasks.find((x) => x.id === id);
    this.deleteTarget = { id, title: t?.title ?? 'this task' };
  }

  cancelDelete() {
    this.deleteTarget = null;
  }

  confirmDelete() {
    if (!this.deleteTarget) return;
    const { id } = this.deleteTarget;
    this.deleteTarget = null;
    this.listError = '';
    this.taskService
      .deleteTask(id)
      .pipe(timeout(15000))
      .subscribe({
        next: () => this.loadTasks(),
        error: (err) => this.onMutationError(err),
      });
  }

  private onMutationError(err: unknown) {
    if (err instanceof HttpErrorResponse && err.status === 404) {
      this.showResyncedMessage = true;
      this.loadTasks();
      return;
    }
    this.listError = this.formatHttpError(err);
  }

  private formatHttpError(err: unknown): string {
    if (err instanceof TimeoutError) {
      return 'The server took too long. Check the API (port 3000).';
    }
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return 'No connection. Run the backend: cd backend → npm run dev';
      }
      return err.message || 'Request failed.';
    }
    return 'Something went wrong.';
  }
}
