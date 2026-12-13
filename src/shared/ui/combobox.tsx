import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "./button";
import { Popover, PopoverTrigger, PopoverContent } from "./popover";
import {
  Command,
  CommandList,
  CommandInput,
  CommandItem,
  CommandEmpty,
} from "./command";

type ComboboxProps = {
  label: string;
  placeholder: string;
  emptyText: string;
  options: readonly { value: string; label: string; disabled?: boolean }[];
  value?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
};

export function Combobox({
  label,
  placeholder,
  emptyText,
  options,
  value,
  onChange,
  disabled,
  invalid,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((item) => item.value === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          className="w-full justify-between text-left"
          disabled={disabled}
          aria-invalid={invalid}
          aria-label={label + ", " + (selected?.label ?? placeholder)}
        >
          {selected?.label ?? placeholder}
          <ChevronsUpDown aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label={label}
        className="w-(--radix-popover-trigger-width) p-0"
      >
        <Command label={label}>
          <CommandInput placeholder={placeholder} aria-label={label} />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            {options.map((item) => (
              <CommandItem
                key={item.value}
                value={item.value}
                keywords={[item.label]}
                disabled={item.disabled}
                onSelect={() => {
                  onChange(item.value);
                  setOpen(false);
                }}
              >
                {item.label}
                {value === item.value && (
                  <Check aria-hidden className="ml-auto" />
                )}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
