import { mockUser } from "@/mocks/user.mock";

export default function PerfilPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold font-heading text-uct-base-text">
        Mi Perfil
      </h1>
      <div className="p-6 bg-uct-card rounded-xl border border-uct-border shadow-sm space-y-2">
        <p className="text-base font-bold text-uct-base-text">{mockUser.name}</p>
        <p className="text-xs text-uct-text-secondary">{mockUser.program}</p>
        <p className="text-xs text-uct-text-muted">RUT: {mockUser.rut}</p>
        <p className="text-xs text-uct-text-muted">{mockUser.email}</p>
      </div>
    </div>
  );
}
