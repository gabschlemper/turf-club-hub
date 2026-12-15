import * as React from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";

import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DatePickerInputProps {
  value?: Date;
  onChange: (date: Date | undefined) => void;
  placeholder?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
}

/** Turns "31122026" (or "31/12/2026") into a local Date, or null when impossible. */
function parseTypedDate(text: string): Date | null {
  const digits = text.replace(/\D/g, "");
  if (digits.length !== 8) return null;

  const day = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const year = Number(digits.slice(4));

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (year < 1900 || year > 2200) return null;

  const date = new Date(year, month - 1, day, 12, 0, 0);
  // Reject impossible dates such as 31/02 or 30/04.
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
}

/** Masks digits as DD/MM/AAAA while the person types. */
function maskDateDigits(digits: string): string {
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function DatePickerInput({
  value,
  onChange,
  placeholder = "DD/MM/AAAA",
  id,
  className,
  disabled,
}: DatePickerInputProps) {
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  // Keep the box in sync when the date is set from outside (edit mode, reset...).
  React.useEffect(() => {
    setText(value ? format(value, "dd/MM/yyyy") : "");
    setError(null);
  }, [value]);

  const handleTextChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 8);
    setText(maskDateDigits(digits));
    setError(null);

    if (digits.length === 8) {
      const parsed = parseTypedDate(digits);
      if (parsed) {
        onChange(parsed);
      } else {
        setError("Data inválida. Use DD/MM/AAAA");
      }
    }
  };

  const handleBlur = () => {
    const digits = text.replace(/\D/g, "");
    if (digits.length === 0) {
      setError(null);
      onChange(undefined);
      return;
    }
    const parsed = parseTypedDate(digits);
    if (parsed) {
      setError(null);
      onChange(parsed);
    } else {
      setError("Data inválida. Use DD/MM/AAAA");
    }
  };

  const handleSelect = (date: Date | undefined) => {
    onChange(date);
    setText(date ? format(date, "dd/MM/yyyy") : "");
    setError(null);
    setOpen(false);
  };

  return (
    <div className={cn("space-y-1", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <div className="relative">
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Abrir calendário"
              disabled={disabled}
              // keep focus in the text box so typing is never interrupted
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setOpen((prev) => !prev)}
              className="absolute right-0 top-0 flex h-full w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarIcon className="h-4 w-4" />
            </button>
          </PopoverTrigger>
          <input
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder={placeholder}
            value={text}
            disabled={disabled}
            onChange={(event) => handleTextChange(event.target.value)}
            onBlur={handleBlur}
            className={cn(
              "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pr-10 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
              error && "border-destructive focus-visible:ring-destructive",
            )}
          />
        </div>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={value}
            onSelect={handleSelect}
            locale={ptBR}
            initialFocus
            className={cn("p-3 pointer-events-auto")}
          />
        </PopoverContent>
      </Popover>
      {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
    </div>
  );
}
