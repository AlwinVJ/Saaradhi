import { useState } from "react";
import { addMonths, startOfMonth, getDaysInMonth, format, addDays } from "date-fns";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AVAILABILITY_META } from "@/constants";
import { toISODate } from "@/utils/format";
import type { Availability } from "@/types";
export function AvailabilityCalendar({
  records,
  selected = [],
  onSelect,
  editable = false,
}: {
  records: Availability[];
  selected?: string[];
  onSelect?: (date: string) => void;
  editable?: boolean;
}) {
  const [month, setMonth] = useState(startOfMonth(new Date()));
  const days = Array.from({ length: getDaysInMonth(month) }, (_, i) => addDays(month, i));
  const offset = (month.getDay() + 6) % 7;
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-sans font-semibold">{format(month, "MMMM yyyy")}</h3>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous month"
            onClick={() => setMonth(addMonths(month, -1))}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next month"
            onClick={() => setMonth(addMonths(month, 1))}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} className="py-2 text-xs text-muted-foreground">
            {d}
          </span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {days.map((d) => {
          const date = toISODate(d);
          const status = records.find((r) => r.date === date)?.status ?? "on_request";
          const blocked = ["booked", "maintenance", "unavailable"].includes(status);
          return (
            <Button
              key={date}
              variant="ghost"
              disabled={!editable && (blocked || date < toISODate(new Date()))}
              title={AVAILABILITY_META[status].label}
              aria-label={`${date} ${AVAILABILITY_META[status].label}`}
              onClick={() => onSelect?.(date)}
              className={`relative h-11 w-full px-0 ${selected.includes(date) ? "bg-primary text-primary-foreground" : blocked ? "bg-muted text-muted-foreground" : status === "available" ? "bg-primary-soft text-primary" : "bg-accent-soft"}`}
            >
              {d.getDate()}
              {selected.includes(date) ? (
                <Check className="absolute right-0 top-0 size-2.5" />
              ) : (
                <span
                  className={`absolute bottom-1 size-1 rounded-full ${AVAILABILITY_META[status].dot}`}
                />
              )}
            </Button>
          );
        })}
      </div>
      <div className="mt-5 flex flex-wrap gap-4 text-[10px] text-muted-foreground">
        {(["available", "on_request", "booked", "maintenance"] as const).map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className={`size-2 rounded-full ${AVAILABILITY_META[s].dot}`} />
            {AVAILABILITY_META[s].label}
          </span>
        ))}
      </div>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">
        Availability is indicative. Only your operator can confirm a booking.
      </p>
    </div>
  );
}
