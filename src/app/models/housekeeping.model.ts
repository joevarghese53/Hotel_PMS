export interface HousekeepingTask {
  id: string;
  roomId: string;
  type: TaskType;
  status: TaskStatus;
  priority: Priority;
  assignedTo?: string;
  scheduledFor: Date;
  completedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum TaskType {
  CLEANING = 'cleaning',
  MAINTENANCE = 'maintenance',
  INSPECTION = 'inspection',
  DEEP_CLEAN = 'deep_clean',
  SETUP = 'setup'
}

export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export enum Priority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}

export interface HousekeepingSchedule {
  id: string;
  roomId: string;
  date: Date;
  tasks: HousekeepingTask[];
  status: ScheduleStatus;
  assignedStaff: string[];
}

export enum ScheduleStatus {
  SCHEDULED = 'scheduled',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed'
}

export interface RoomInspection {
  id: string;
  roomId: string;
  inspectorId: string;
  inspectionDate: Date;
  status: InspectionStatus;
  issues: InspectionIssue[];
  notes?: string;
  photos?: string[];
}

export enum InspectionStatus {
  PASSED = 'passed',
  FAILED = 'failed',
  NEEDS_ATTENTION = 'needs_attention'
}

export interface InspectionIssue {
  id: string;
  description: string;
  severity: IssueSeverity;
  resolved: boolean;
  resolvedAt?: Date;
  resolvedBy?: string;
}

export enum IssueSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}
