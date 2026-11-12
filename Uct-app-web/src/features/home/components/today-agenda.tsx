import Link from "next/link";
import { MdAccessTime, MdMeetingRoom, MdPersonOutline, MdCheckCircleOutline } from "react-icons/md";
import { ScheduleBlock } from "@/types/schedule";
import { Chip } from "@/components/ui/chip";

interface TodayAgendaProps {
  blocks: ScheduleBlock[];
}

export function TodayAgenda({ blocks }: TodayAgendaProps) {
  if (blocks.length === 0) {
    return (
      <section className="bg-uct-card border border-uct-border rounded-2xl p-6 text-center space-y-3 shadow-sm">
        <MdCheckCircleOutline className="w-8 h-8 text-uct-success-text mx-auto" />
        <div className="space-y-1">
          <h3 className="font-heading font-bold text-base text-uct-base-text">
            Sin clases programadas para hoy
          </h3>
          <p className="text-xs text-uct-text-secondary">
            ¡Aprovecha el día para estudiar o descansar!
          </p>
        </div>
        <Link
          href="/horarios"
          className="inline-flex items-center text-xs font-semibold text-uct-primary hover:underline pt-1"
        >
          Consultar horario semanal completo →
        </Link>
      </section>
    );
  }

  const primaryBlock = blocks[0];
  const upcomingBlocks = blocks.slice(1);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold font-heading text-uct-base-text tracking-wide uppercase">
          Tu Jornada Hoy
        </h2>
        <Chip variant="blue">{blocks.length} clases hoy</Chip>
      </div>

      <div className="bg-uct-card border border-uct-border rounded-2xl p-5 shadow-sm space-y-4">
        {/* Próxima Clase (Hero) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-uct-primary">
              <span className="w-2 h-2 rounded-full bg-uct-primary animate-pulse" />
              Siguiente bloque
            </span>
            <Chip variant="gold">En 30 min</Chip>
          </div>

          <div>
            <h3 className="text-lg font-bold font-heading text-uct-base-text tracking-tight">
              {primaryBlock.courseName}
            </h3>
            <p className="text-xs font-mono text-uct-text-muted mt-0.5">
              {primaryBlock.courseCode} · {primaryBlock.type.toUpperCase()}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-uct-border">
            <div className="flex items-center gap-2">
              <MdAccessTime className="w-4 h-4 text-uct-text-secondary shrink-0" />
              <div>
                <p className="text-xs text-uct-text-muted uppercase">Horario</p>
                <p className="text-xs font-semibold tabular-nums text-uct-base-text">
                  {primaryBlock.startTime} - {primaryBlock.endTime}
                </p>
              </div>
            </div>

            <Link
              href={`/campus?sala=${primaryBlock.room.toLowerCase()}`}
              className="flex items-center gap-2 group p-1 -m-1 rounded-lg hover:bg-uct-primary/5 transition-colors"
              title="Localizar sala en Campus"
            >
              <MdMeetingRoom className="w-4 h-4 text-uct-primary shrink-0" />
              <div>
                <p className="text-xs text-uct-text-muted uppercase">Ubicación</p>
                <p className="text-xs font-semibold text-uct-primary group-hover:underline flex items-center gap-1">
                  <span>Sala {primaryBlock.room}</span>
                  <span className="text-xs font-normal">📍</span>
                </p>
              </div>
            </Link>
          </div>

          {primaryBlock.professor && (
            <div className="flex items-center gap-2 text-xs text-uct-text-secondary">
              <MdPersonOutline className="w-4 h-4 text-uct-text-muted shrink-0" />
              <span>
                Docente: <strong className="font-semibold text-uct-base-text">{primaryBlock.professor}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Siguientes clases del día */}
        {upcomingBlocks.length > 0 && (
          <div className="pt-3 border-t border-uct-border space-y-2.5">
            <p className="text-xs font-bold text-uct-text-secondary uppercase tracking-wider">
              Más tarde hoy
            </p>
            <div className="space-y-2">
              {upcomingBlocks.map((block) => (
                <div
                  key={block.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-uct-bg/80 border border-uct-border/60 text-xs hover:border-uct-primary/30 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono tabular-nums font-semibold text-uct-text-secondary shrink-0">
                      {block.startTime}
                    </span>
                    <span className="font-semibold text-uct-base-text truncate">
                      {block.courseName}
                    </span>
                  </div>
                  <span className="font-medium text-uct-text-secondary shrink-0 ml-2">
                    {block.room}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
