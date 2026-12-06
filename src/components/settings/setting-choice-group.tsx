import type { ReactNode } from "react";

export interface SettingChoice<Value extends string> {
  label: string;
  value: Value;
  content?: ReactNode;
}

interface SettingChoiceGroupProps<Value extends string> {
  legend: string;
  value: Value;
  options: readonly SettingChoice<Value>[];
  onChange: (value: Value) => void;
  optionsClassName?: string;
}

export function SettingChoiceGroup<Value extends string>({
  legend,
  value,
  options,
  onChange,
  optionsClassName,
}: SettingChoiceGroupProps<Value>) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className={`setting-choice-options ${optionsClassName ?? ""}`}>
        {options.map((option) => (
          <button
            aria-pressed={value === option.value}
            className={value === option.value ? "selected" : ""}
            key={option.value}
            onClick={() => onChange(option.value)}
            type="button"
          >
            {option.content ?? option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
