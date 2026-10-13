import { MdAccessTime, MdMeetingRoom, MdPersonOutline } from "react-icons/md";
import { ScheduleBlock } from "@/types/schedule";
import { Chip } from "@/components/ui/chip";

interface NextClassCardProps {
  block: ScheduleBlock;
}

export function NextClassCard({ block }: NextClassCardProps) {
  return (
    <section className="space-y-2.5">
      <div className="bg-uct-card border border-uct-border border-l-4 border-l-uct-accent rounded-xl p-5 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-uct-text-secondary">
            Próxima clase
          </span>
          <Chip variant="gold">En 30 min</Chip>
        </div>

        <div>
          <h3 className="text-lg font-bold font-heading text-uct-base-text tracking-tight">
            {block.courseName}
          </h3>
          <p className="text-xs text-uct-text-muted font-mono mt-0.5">
            {block.courseCode}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1 border-t border-uct-border/60">
          <div className="flex items-center gap-2">
            <MdAccessTime className="w-4 h-4 text-uct-text-secondary shrink-0" />
            <div>
              <p className="text-xs text-uct-text-muted uppercase">Horario</p>
              <p className="text-xs font-semibold text-uct-base-text">
                {block.startTime} - {block.endTime}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <MdMeetingRoom className="w-4 h-4 text-uct-text-secondary shrink-0" />
            <div>
              <p className="text-xs text-uct-text-muted uppercase">Sala</p>
              <p className="text-xs font-semibold text-uct-base-text">
                {block.room}
              </p>
            </div>
          </div>
        </div>

        {block.professor && (
          <div className="flex items-center gap-2 text-xs text-uct-text-secondary pt-1">
            <MdPersonOutline className="w-4 h-4 text-uct-text-muted shrink-0" />
            <span>
              Profesor: <strong className="font-semibold text-uct-base-text">{block.professor}</strong>
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
