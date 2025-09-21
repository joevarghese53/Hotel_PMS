import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RoomService } from '../../services/room.service';
import { Room, RoomType, RoomStatus } from '../../models';

@Component({
  selector: 'app-rooms',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatChipsModule,
    MatDialogModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatTooltipModule
  ],
  templateUrl: './rooms.component.html',
  styleUrl: './rooms.component.scss'
})
export class RoomsComponent implements OnInit {
  public rooms = signal<Room[]>([]);
  public roomTypes = signal<RoomType[]>([]);
  public isLoading = signal(false);
  public showAddForm = signal(false);
  public editingRoom = signal<Room | null>(null);

  public roomForm: FormGroup;
  public displayedColumns: string[] = ['number', 'type', 'floor', 'status', 'price', 'actions'];

  constructor(
    private roomService: RoomService,
    private formBuilder: FormBuilder,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {
    this.roomForm = this.createRoomForm();
  }

  ngOnInit(): void {
    this.loadRooms();
    this.loadRoomTypes();
  }

  private createRoomForm(): FormGroup {
    return this.formBuilder.group({
      number: ['', [Validators.required, Validators.pattern(/^\d+$/)]],
      type: ['', Validators.required],
      floor: [1, [Validators.required, Validators.min(1), Validators.max(50)]],
      status: [RoomStatus.AVAILABLE, Validators.required],
      basePrice: [0, [Validators.required, Validators.min(0)]],
      maxOccupancy: [2, [Validators.required, Validators.min(1), Validators.max(10)]],
      size: [25, [Validators.required, Validators.min(10)]],
      description: [''],
      amenities: [[]]
    });
  }

  private loadRooms(): void {
    this.isLoading.set(true);
    this.roomService.getRooms().subscribe(rooms => {
      this.rooms.set(rooms);
      this.isLoading.set(false);
    });
  }

  private loadRoomTypes(): void {
    this.roomService.getRoomTypes().subscribe(roomTypes => {
      this.roomTypes.set(roomTypes);
    });
  }

  public onAddRoom(): void {
    this.showAddForm.set(true);
    this.editingRoom.set(null);
    this.roomForm.reset();
    this.roomForm.patchValue({
      status: RoomStatus.AVAILABLE,
      floor: 1,
      basePrice: 0,
      maxOccupancy: 2,
      size: 25,
      amenities: []
    });
  }

  public onEditRoom(room: Room): void {
    this.editingRoom.set(room);
    this.showAddForm.set(true);
    this.roomForm.patchValue({
      number: room.number,
      type: room.type.id,
      floor: room.floor,
      status: room.status,
      basePrice: room.basePrice,
      maxOccupancy: room.maxOccupancy,
      size: room.size,
      description: room.description || '',
      amenities: room.amenities || []
    });
  }

  public onSaveRoom(): void {
    if (this.roomForm.valid) {
      const formValue = this.roomForm.value;
      const selectedRoomType = this.roomTypes().find(rt => rt.id === formValue.type);
      
      if (!selectedRoomType) {
        this.snackBar.open('Please select a valid room type', 'Close', { duration: 3000 });
        return;
      }

      const roomData: Omit<Room, 'id' | 'createdAt' | 'updatedAt'> = {
        number: formValue.number,
        type: selectedRoomType,
        floor: formValue.floor,
        status: formValue.status,
        amenities: formValue.amenities || [],
        basePrice: formValue.basePrice,
        maxOccupancy: formValue.maxOccupancy,
        size: formValue.size,
        description: formValue.description
      };

      if (this.editingRoom()) {
        // Update existing room
        this.roomService.updateRoom(this.editingRoom()!.id, roomData);
        this.snackBar.open('Room updated successfully', 'Close', { duration: 3000 });
      } else {
        // Create new room
        this.roomService.createRoom(roomData);
        this.snackBar.open('Room added successfully', 'Close', { duration: 3000 });
      }

      this.showAddForm.set(false);
      this.editingRoom.set(null);
      this.loadRooms();
    } else {
      this.markFormGroupTouched();
      this.snackBar.open('Please fill in all required fields', 'Close', { duration: 3000 });
    }
  }

  public onCancelEdit(): void {
    this.showAddForm.set(false);
    this.editingRoom.set(null);
    this.roomForm.reset();
  }

  public onDeleteRoom(room: Room): void {
    if (confirm(`Are you sure you want to delete room ${room.number}?`)) {
      this.roomService.deleteRoom(room.id);
      this.snackBar.open('Room deleted successfully', 'Close', { duration: 3000 });
      this.loadRooms();
    }
  }

  public onUpdateRoomStatus(room: Room, status: any): void {
    this.roomService.updateRoomStatus(room.id, status);
    this.snackBar.open(`Room ${room.number} status updated to ${status}`, 'Close', { duration: 3000 });
    this.loadRooms();
  }

  private markFormGroupTouched(): void {
    Object.keys(this.roomForm.controls).forEach(key => {
      const control = this.roomForm.get(key);
      control?.markAsTouched();
    });
  }

  public getStatusColor(status: RoomStatus): string {
    switch (status) {
      case RoomStatus.AVAILABLE:
        return 'primary';
      case RoomStatus.OCCUPIED:
        return 'warn';
      case RoomStatus.OUT_OF_ORDER:
        return 'accent';
      case RoomStatus.CLEANING:
        return 'basic';
      case RoomStatus.MAINTENANCE:
        return 'warn';
      default:
        return 'basic';
    }
  }

  public getStatusIcon(status: RoomStatus): string {
    switch (status) {
      case RoomStatus.AVAILABLE:
        return 'check_circle';
      case RoomStatus.OCCUPIED:
        return 'person';
      case RoomStatus.OUT_OF_ORDER:
        return 'block';
      case RoomStatus.CLEANING:
        return 'cleaning_services';
      case RoomStatus.MAINTENANCE:
        return 'build';
      default:
        return 'help';
    }
  }

  public formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }
}
