import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { Task } from '../models/task.model';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);

  get apiUrl(): string {
    if (isPlatformBrowser(this.platformId) && typeof window !== 'undefined' && window.location) {
      return `http://${window.location.hostname}:3000/tasks`;
    }
    return 'http://localhost:3000/tasks';
  }

  getTasks(): Observable<Task[]> {
    const params = new HttpParams().set('_', String(Date.now()));
    return this.http.get<unknown[]>(this.apiUrl, { params }).pipe(
      map((rows) => (Array.isArray(rows) ? rows : []).map((r) => this.normalizeTask(r)))
    );
  }

  private normalizeTask(raw: unknown): Task {
    const o = raw as Record<string, unknown>;
    return {
      id: String(o['id'] ?? ''),
      title: String(o['title'] ?? ''),
      description: String(o['description'] ?? ''),
      completed: o['completed'] === true,
      createdAt: o['createdAt'] != null ? new Date(String(o['createdAt'])) : new Date(),
    };
  }

  createTask(title: string, description: string): Observable<Task> {
    return this.http
      .post<unknown>(this.apiUrl, { title, description })
      .pipe(map((r) => this.normalizeTask(r)));
  }

  setTaskCompleted(id: string, completed: boolean): Observable<Task> {
    return this.http
      .patch<unknown>(`${this.apiUrl}/${encodeURIComponent(id)}`, { completed })
      .pipe(map((r) => this.normalizeTask(r)));
  }

  deleteTask(id: string): Observable<void> {
    const url = `${this.apiUrl}/${encodeURIComponent(id)}`;
    return this.http
      .delete(url, { responseType: 'text' as const, observe: 'body' })
      .pipe(map(() => void 0));
  }
}
