import { Role } from './register.dto';

export class UserResponseDto {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role: Role;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}