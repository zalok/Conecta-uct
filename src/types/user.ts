export interface User {
  id: string;
  rut: string;
  name: string;
  firstName: string;
  lastName: string;
  program: string; // Carrera
  email: string;
  photoUrl?: string;
}
