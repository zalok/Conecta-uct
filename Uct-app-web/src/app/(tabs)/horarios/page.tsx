export default function HorariosPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold font-heading text-uct-base-text">
        Mis Horarios
      </h1>
      <p className="text-sm text-uct-text-secondary">
        Primer Semestre 2026
      </p>
      <div className="p-8 text-center bg-uct-card rounded-xl border border-uct-border shadow-sm text-uct-text-muted">
        Cargando horario semanal...
      </div>
    </div>
  );
}
