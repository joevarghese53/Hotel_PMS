import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatMenuModule } from '@angular/material/menu';
import { HousekeepingService } from '../../services/housekeeping.service';
import { RoomService } from '../../services/room.service';
import { HousekeepingTask, TaskType, TaskStatus, Priority, Room, RoomStatus } from '../../models';

@Component({
  selector: 'app-housekeeping',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSnackBarModule,
    MatTooltipModule,
    MatChipsModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatMenuModule
  ],
  templateUrl: './housekeeping.component.html',
  styleUrls: ['./housekeeping.component.scss']
})
export class HousekeepingComponent implements OnInit {
  public tasks = signal<HousekeepingTask[]>([]);
  public rooms = signal<Room[]>([]);
  public showForm = signal(false);
  public statusFilter = signal<'' | TaskStatus>('');
  public priorityFilter = signal<'' | Priority>('');
  public typeFilter = signal<'' | TaskType>('');
  public search = signal('');
  public taskForm: FormGroup;

  public displayedColumns = ['room', 'type', 'priority', 'scheduled', 'assigned', 'status', 'actions'];

  public TaskType = TaskType;
  public TaskStatus = TaskStatus;
  public Priority = Priority;

  public filteredTasks = computed(() => {
    const term = this.search().toLowerCase();
    const status = this.statusFilter();
    const priority = this.priorityFilter();
    const type = this.typeFilter();
    const roomMap = new Map(this.rooms().map(r => [r.id, r.number] as [string, string]));
    return this.tasks().filter(t => {
      if (status && t.status !== status) return false;
      if (priority && t.priority !== priority) return false;
      if (type && t.type !== type) return false;
      if (term) {
        const rn = roomMap.get(t.roomId) || '';
        const hay = `${rn} ${t.notes || ''} ${t.assignedTo || ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  });

  constructor(
    private fb: FormBuilder,
    private housekeeping: HousekeepingService,
    private roomService: RoomService,
    private snackBar: MatSnackBar
  ) {
    this.taskForm = this.fb.group({
      roomId: ['', Validators.required],
      type: [TaskType.CLEANING, Validators.required],
      priority: [Priority.MEDIUM, Validators.required],
      scheduledFor: [new Date(), Validators.required],
      assignedTo: [''],
      notes: ['']
    });
  }

  ngOnInit(): void {
    this.housekeeping.getTasks().subscribe(ts => this.tasks.set(ts));
    this.roomService.getRooms().subscribe(rs => this.rooms.set(rs));
  }

  private statusForTaskType(type: TaskType): RoomStatus | null {
    switch (type) {
      case TaskType.CLEANING:
        return RoomStatus.CLEANING;
      case TaskType.DEEP_CLEAN:
        return RoomStatus.CLEANING;
      case TaskType.SETUP:
        return RoomStatus.CLEANING;
      case TaskType.MAINTENANCE:
        return RoomStatus.MAINTENANCE;
      case TaskType.INSPECTION:
      default:
        return null;
    }
  }

  public roomLabel(roomId: string): string {
    const r = this.rooms().find(x => x.id === roomId);
    return r ? `#${r.number}` : '—';
  }

  public onAdd(): void {
    this.showForm.set(true)
    this.taskForm.reset({
      roomId: '', type: TaskType.CLEANING, priority: Priority.MEDIUM, scheduledFor: new Date(), assignedTo: '', notes: ''
    })
  }
  public onCancelForm(): void { this.showForm.set(false); }
  public onSave(): void {
    if (this.taskForm.invalid) { this.snackBar.open('Fill all required fields', 'Close', { duration: 2500 }); return; }
    const val = this.taskForm.value as any;
    const created = this.housekeeping.createTask({
      roomId: val.roomId,
      type: val.type,
      status: TaskStatus.PENDING,
      priority: val.priority,
      assignedTo: val.assignedTo || undefined,
      scheduledFor: val.scheduledFor,
      notes: val.notes || undefined
    });
    const mapped = this.statusForTaskType(val.type);
    if (mapped) {
      this.roomService.updateRoomStatus(val.roomId, mapped);
    }
    this.showForm.set(false);
    this.snackBar.open('Task created', 'Close', { duration: 2000 });
  }

  public onStartTask(task: HousekeepingTask): void {
    this.housekeeping.updateTask(task.id, { status: TaskStatus.IN_PROGRESS });
    const mapped = this.statusForTaskType(task.type);
    if (mapped) {
      this.roomService.updateRoomStatus(task.roomId, mapped);
    }
  }

  public onCompleteTask(task: HousekeepingTask): void {
    this.housekeeping.completeTask(task.id);
    const mapped = this.statusForTaskType(task.type);
    if (mapped) {
      // Only revert to AVAILABLE if no other active housekeeping tasks exist for this room
      if (!this.housekeeping.hasActiveTasksForRoom(task.roomId)) {
        this.roomService.updateRoomStatus(task.roomId, RoomStatus.AVAILABLE);
      }
    }
  }

  public onCancelTask(task: HousekeepingTask): void {
    this.housekeeping.updateTask(task.id, { status: TaskStatus.CANCELLED });
    const mapped = this.statusForTaskType(task.type);
    if (mapped) {
      if (!this.housekeeping.hasActiveTasksForRoom(task.roomId)) {
        this.roomService.updateRoomStatus(task.roomId, RoomStatus.AVAILABLE);
      }
    }
  }

  public onAssign(task: HousekeepingTask, staff: string): void {
    this.housekeeping.assignTask(task.id, staff);
    const mapped = this.statusForTaskType(task.type);
    if (mapped) {
      this.roomService.updateRoomStatus(task.roomId, mapped);
    }
    this.snackBar.open('Task assigned', 'Close', { duration: 1500 });
  }
}
