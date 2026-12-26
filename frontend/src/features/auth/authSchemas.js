import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_])/, 'Needs uppercase, lowercase, number & symbol'),
    confirmPassword: z.string(),
    phone: z.string().regex(/^\+?[0-9]{7,15}$/, 'Enter a valid phone number'),
    role: z.enum(['patient', 'doctor']),
    dateOfBirth: z.string().optional(),
    gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
    specialization: z.string().optional(),
    licenseNumber: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })
  .refine((data) => data.role !== 'patient' || !!data.dateOfBirth, {
    message: 'Date of birth is required for patients',
    path: ['dateOfBirth'],
  })
  .refine((data) => data.role !== 'doctor' || !!data.specialization, {
    message: 'Specialization is required for doctors',
    path: ['specialization'],
  });