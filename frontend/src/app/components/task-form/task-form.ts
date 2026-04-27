import { Component, EventEmitter, Output, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { timeout, TimeoutError, finalize } from 'rxjs';
import { Task } from '../../models/task.model';
import { TaskService } from '../../services/task.service';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './task-form.html',
  styleUrl: './task-form.scss',
})
export class TaskFormComponent {
  private taskService = inject(TaskService);

  @Output() taskCreated = new EventEmitter<Task>();

  title = '';
  description = '';
  error = '';
  apiError = '';
  saving = false;

  submit() {
    if (this.saving) return;
    if (!this.title.trim() || !this.description.trim()) {
      this.error = 'Please enter both a title and a description.';
      return;
    }
    this.error = '';
    this.apiError = '';
    this.saving = true;

    this.taskService
      .createTask(this.title.trim(), this.description.trim())
      .pipe(
        timeout(20000),
        finalize(() => {
          this.saving = false;
        })
      )
      .subscribe({
        next: (created) => {
          this.title = '';
          this.description = '';
          this.apiError = '';
          this.taskCreated.emit(created);
        },
        error: (err) => {
          this.apiError = this.formatError(err);
        },
      });
  }

  private formatError(err: unknown): string {
    if (err instanceof TimeoutError) {
      return 'Timed out. Start the API: cd backend → npm run dev (port 3000).';
    }
    if (err instanceof HttpErrorResponse) {
      if (err.error && typeof err.error === 'object' && err.error !== null && 'error' in err.error) {
        return String((err.error as { error: string }).error);
      }
      if (err.status === 0) {
        return 'Cannot reach the API. In another terminal: cd backend → npm run dev (port 3000).';
      }
      return err.message || 'Request failed.';
    }
    return 'Something went wrong. Try again.';
  }
}
