import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Task } from '../../models/task.model';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './task-list.html',
  styleUrl: './task-list.scss',
})
export class TaskListComponent {
  @Input() tasks: Task[] = [];
  @Output() toggle = new EventEmitter<string>();
  @Output() delete = new EventEmitter<string>();

  onToggle(event: Event, id: string) {
    event.stopPropagation();
    event.preventDefault();
    this.toggle.emit(id);
  }

  onDelete(event: Event, id: string) {
    event.stopPropagation();
    event.preventDefault();
    this.delete.emit(id);
  }
}
