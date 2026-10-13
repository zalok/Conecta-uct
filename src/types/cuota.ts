export interface Cuota {
  id: number;
  carrera: string;
  fechaVencimiento: string;
  anio: string;
  cuota: string;
  montoCuota: string;
  montoCobrar: string;
  interes: string;
  multa: string;
  gastos: string;
  pagos: string;
  saldo: string;
}

export interface CuotasApiResponse {
  bNoCaptcha: boolean;
  aPersona: {
    mper_rut: string;
    mper_dv: string;
    mper_nombres: string;
    mper_apellido_materno: string;
    mper_apellido_paterno: string;
  }[];
  success: string;
  oView: string;
  bDeudas: boolean;
  email: string;
}
