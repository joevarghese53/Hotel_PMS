import { Injectable, signal } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { 
  HousekeepingTask, 
  TaskType, 
  TaskStatus, 
  Priority, 
  HousekeepingSchedule, 
  ScheduleStatus,
  RoomInspection,
  InspectionStatus,
  InspectionIssue,
  IssueSeverity
} from '../models';
import { StorageService } from './storage.service';

@Injectable({
  providedIn: 'root'
})
export class HousekeepingService {
  private tasksSubject = new BehaviorSubject<HousekeepingTask[]>([]);
  private schedulesSubject = new BehaviorSubject<HousekeepingSchedule[]>([]);
  private inspectionsSubject = new BehaviorSubject<RoomInspection[]>([]);

  public tasks$ = this.tasksSubject.asObservable();
  public schedules$ = this.schedulesSubject.asObservable();
  public inspections$ = this.inspectionsSubject.asObservable();

  // Signals for reactive state
  public tasks = signal<HousekeepingTask[]>([]);
  public schedules = signal<HousekeepingSchedule[]>([]);
  public inspections = signal<RoomInspection[]>([]);

  constructor(private storageService: StorageService) {
    this.initializeData();
  }

  private initializeData(): void {
    const savedTasks = this.storageService.getItem<HousekeepingTask[]>('housekeepingTasks');
    const savedSchedules = this.storageService.getItem<HousekeepingSchedule[]>('housekeepingSchedules');
    const savedInspections = this.storageService.getItem<RoomInspection[]>('roomInspections');

    if (savedTasks) {
      this.tasks.set(savedTasks);
      this.tasksSubject.next(savedTasks);
    } else {
      this.tasks.set([]);
      this.tasksSubject.next([]);
    }

    if (savedSchedules) {
      this.schedules.set(savedSchedules);
      this.schedulesSubject.next(savedSchedules);
    } else {
      this.schedules.set([]);
      this.schedulesSubject.next([]);
    }

    if (savedInspections) {
      this.inspections.set(savedInspections);
      this.inspectionsSubject.next(savedInspections);
    } else {
      this.inspections.set([]);
      this.inspectionsSubject.next([]);
    }
  }

  // Task Management
  getTasks(): Observable<HousekeepingTask[]> {
    return this.tasks$;
  }

  getTaskById(id: string): HousekeepingTask | undefined {
    return this.tasks().find(task => task.id === id);
  }

  getTasksByRoom(roomId: string): HousekeepingTask[] {
    return this.tasks().filter(task => task.roomId === roomId);
  }

  getTasksByStatus(status: TaskStatus): HousekeepingTask[] {
    return this.tasks().filter(task => task.status === status);
  }

  getTasksByPriority(priority: Priority): HousekeepingTask[] {
    return this.tasks().filter(task => task.priority === priority);
  }

  getTasksByStaff(staffId: string): HousekeepingTask[] {
    return this.tasks().filter(task => task.assignedTo === staffId);
  }

  createTask(taskData: Omit<HousekeepingTask, 'id' | 'createdAt' | 'updatedAt'>): HousekeepingTask {
    const newTask: HousekeepingTask = {
      ...taskData,
      id: this.storageService.generateId(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const tasks = [...this.tasks(), newTask];
    this.tasks.set(tasks);
    this.tasksSubject.next(tasks);
    this.storageService.setItem('housekeepingTasks', tasks);

    return newTask;
  }

  updateTask(taskId: string, updates: Partial<HousekeepingTask>): void {
    const tasks = this.tasks();
    const taskIndex = tasks.findIndex(task => task.id === taskId);
    
    if (taskIndex !== -1) {
      tasks[taskIndex] = {
        ...tasks[taskIndex],
        ...updates,
        updatedAt: new Date()
      };
      
      this.tasks.set([...tasks]);
      this.tasksSubject.next([...tasks]);
      this.storageService.setItem('housekeepingTasks', tasks);
    }
  }

  completeTask(taskId: string, notes?: string): void {
    this.updateTask(taskId, {
      status: TaskStatus.COMPLETED,
      completedAt: new Date(),
      notes: notes || this.tasks().find(t => t.id === taskId)?.notes
    });
  }

  assignTask(taskId: string, staffId: string): void {
    this.updateTask(taskId, { assignedTo: staffId });
  }

  // Schedule Management
  getSchedules(): Observable<HousekeepingSchedule[]> {
    return this.schedules$;
  }

  getScheduleById(id: string): HousekeepingSchedule | undefined {
    return this.schedules().find(schedule => schedule.id === id);
  }

  getSchedulesByDate(date: Date): HousekeepingSchedule[] {
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    
    return this.schedules().filter(schedule => {
      const scheduleDate = new Date(schedule.date);
      scheduleDate.setHours(0, 0, 0, 0);
      return scheduleDate.getTime() === targetDate.getTime();
    });
  }

  createSchedule(roomId: string, date: Date, tasks: HousekeepingTask[], assignedStaff: string[]): HousekeepingSchedule {
    const schedule: HousekeepingSchedule = {
      id: this.storageService.generateId(),
      roomId,
      date,
      tasks,
      status: ScheduleStatus.SCHEDULED,
      assignedStaff
    };

    const schedules = [...this.schedules(), schedule];
    this.schedules.set(schedules);
    this.schedulesSubject.next(schedules);
    this.storageService.setItem('housekeepingSchedules', schedules);

    return schedule;
  }

  updateScheduleStatus(scheduleId: string, status: ScheduleStatus): void {
    const schedules = this.schedules();
    const scheduleIndex = schedules.findIndex(schedule => schedule.id === scheduleId);
    
    if (scheduleIndex !== -1) {
      schedules[scheduleIndex].status = status;
      
      this.schedules.set([...schedules]);
      this.schedulesSubject.next([...schedules]);
      this.storageService.setItem('housekeepingSchedules', schedules);
    }
  }

  // Room Inspection Management
  getInspections(): Observable<RoomInspection[]> {
    return this.inspections$;
  }

  getInspectionById(id: string): RoomInspection | undefined {
    return this.inspections().find(inspection => inspection.id === id);
  }

  getInspectionsByRoom(roomId: string): RoomInspection[] {
    return this.inspections().filter(inspection => inspection.roomId === roomId);
  }

  getInspectionsByStatus(status: InspectionStatus): RoomInspection[] {
    return this.inspections().filter(inspection => inspection.status === status);
  }

  createInspection(roomId: string, inspectorId: string, issues: InspectionIssue[], notes?: string): RoomInspection {
    const inspection: RoomInspection = {
      id: this.storageService.generateId(),
      roomId,
      inspectorId,
      inspectionDate: new Date(),
      status: issues.length === 0 ? InspectionStatus.PASSED : InspectionStatus.FAILED,
      issues,
      notes,
      photos: []
    };

    const inspections = [...this.inspections(), inspection];
    this.inspections.set(inspections);
    this.inspectionsSubject.next(inspections);
    this.storageService.setItem('roomInspections', inspections);

    return inspection;
  }

  updateInspectionStatus(inspectionId: string, status: InspectionStatus): void {
    const inspections = this.inspections();
    const inspectionIndex = inspections.findIndex(inspection => inspection.id === inspectionId);
    
    if (inspectionIndex !== -1) {
      inspections[inspectionIndex].status = status;
      
      this.inspections.set([...inspections]);
      this.inspectionsSubject.next([...inspections]);
      this.storageService.setItem('roomInspections', inspections);
    }
  }

  resolveIssue(issueId: string, resolvedBy: string): void {
    const inspections = this.inspections();
    inspections.forEach(inspection => {
      const issue = inspection.issues.find(i => i.id === issueId);
      if (issue) {
        issue.resolved = true;
        issue.resolvedAt = new Date();
        issue.resolvedBy = resolvedBy;
      }
    });

    this.inspections.set([...inspections]);
    this.inspectionsSubject.next([...inspections]);
    this.storageService.setItem('roomInspections', inspections);
  }

  // Utility Methods
  getPendingTasksCount(): number {
    return this.tasks().filter(task => task.status === TaskStatus.PENDING).length;
  }

  getHighPriorityTasksCount(): number {
    return this.tasks().filter(task => 
      task.priority === Priority.HIGH || task.priority === Priority.URGENT
    ).length;
  }

  getTasksDueToday(): HousekeepingTask[] {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    
    return this.tasks().filter(task => {
      const scheduledDate = new Date(task.scheduledFor);
      return scheduledDate <= today && task.status === TaskStatus.PENDING;
    });
  }

  getOverdueTasks(): HousekeepingTask[] {
    const now = new Date();
    return this.tasks().filter(task => 
      new Date(task.scheduledFor) < now && 
      task.status === TaskStatus.PENDING
    );
  }

  // Active = Pending or In Progress
  getActiveTasksForRoom(roomId: string): HousekeepingTask[] {
    return this.tasks().filter(t => t.roomId === roomId && (t.status === TaskStatus.PENDING || t.status === TaskStatus.IN_PROGRESS));
  }

  hasActiveTasksForRoom(roomId: string): boolean {
    return this.getActiveTasksForRoom(roomId).length > 0;
  }

  getMaintenanceIssuesCount(): number {
    return this.inspections().reduce((count, inspection) => 
      count + inspection.issues.filter(issue => !issue.resolved).length, 0
    );
  }

  getCriticalIssuesCount(): number {
    return this.inspections().reduce((count, inspection) => 
      count + inspection.issues.filter(issue => 
        !issue.resolved && issue.severity === IssueSeverity.CRITICAL
      ).length, 0
    );
  }

  // Auto-schedule tasks based on room status changes
  scheduleCleaningTask(roomId: string, priority: Priority = Priority.MEDIUM): void {
    this.createTask({
      roomId,
      type: TaskType.CLEANING,
      status: TaskStatus.PENDING,
      priority,
      scheduledFor: new Date(),
      notes: 'Room cleaning required'
    });
  }

  scheduleMaintenanceTask(roomId: string, description: string, priority: Priority = Priority.HIGH): void {
    this.createTask({
      roomId,
      type: TaskType.MAINTENANCE,
      status: TaskStatus.PENDING,
      priority,
      scheduledFor: new Date(),
      notes: description
    });
  }
}
