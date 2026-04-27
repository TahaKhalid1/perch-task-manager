export interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  createdAt: Date;
}

export interface CreateTaskBody {
  title: string;
  description: string;
}

export interface PatchTaskBody {
  completed: boolean;
}
