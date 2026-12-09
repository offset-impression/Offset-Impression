import { Field, Input, Select, Textarea } from "@/components/ui/field";

import {
  DEFAULT_MAX_LENGTH,
  inputName,
  type Answer,
  type Dimensions,
  type FormDefinition,
  type FormField,
} from "../form-definition";

/**
 * Draws a product's enquiry form. Inputs are named f.<key> (and f.<key>.width etc. for sizes),
 * which answersFromFormData() reads back on the server.
 */
export function EnquiryFields({
  definition,
  errors = {},
  values = {},
  idPrefix = "q",
}: {
  definition: FormDefinition;
  errors?: Record<string, string>;
  values?: Record<string, Answer | undefined>;
  idPrefix?: string;
}) {
  if (!definition.length) {
    return <p className="text-sm text-graphite">This product has no extra questions.</p>;
  }
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {definition.map((f) => (
        <Question
          key={f.key}
          field={f}
          error={errors[f.key]}
          value={values[f.key]}
          id={`${idPrefix}-${f.key}`}
        />
      ))}
    </div>
  );
}

const wide = new Set<FormField["type"]>(["textarea", "multiselect", "dimensions", "boolean"]);

function Question({
  field: f,
  error,
  value,
  id,
}: {
  field: FormField;
  error?: string;
  value?: Answer;
  id: string;
}) {
  const aria = {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
  };
  const className = wide.has(f.type) ? "sm:col-span-2" : undefined;
  const common = {
    label: f.label,
    htmlFor: id,
    hint: f.help,
    error,
    optional: !f.required,
    className,
  };

  switch (f.type) {
    case "text":
      return (
        <Field {...common}>
          <Input
            id={id}
            name={inputName(f.key)}
            maxLength={f.max_length ?? DEFAULT_MAX_LENGTH.text}
            defaultValue={typeof value === "string" ? value : ""}
            {...aria}
          />
        </Field>
      );
    case "textarea":
      return (
        <Field {...common}>
          <Textarea
            id={id}
            name={inputName(f.key)}
            maxLength={f.max_length ?? DEFAULT_MAX_LENGTH.textarea}
            defaultValue={typeof value === "string" ? value : ""}
            {...aria}
          />
        </Field>
      );
    case "number":
      return (
        <Field {...common}>
          <Input
            id={id}
            name={inputName(f.key)}
            type="number"
            inputMode="decimal"
            min={f.min}
            max={f.max}
            step={f.step ?? "any"}
            defaultValue={typeof value === "number" ? value : ""}
            {...aria}
          />
        </Field>
      );
    case "date":
      return (
        <Field {...common}>
          <Input
            id={id}
            name={inputName(f.key)}
            type="date"
            defaultValue={typeof value === "string" ? value : ""}
            {...aria}
          />
        </Field>
      );
    case "select":
      return (
        <Field {...common}>
          <Select
            id={id}
            name={inputName(f.key)}
            defaultValue={typeof value === "string" ? value : ""}
            {...aria}
          >
            <option value="">Choose…</option>
            {f.options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </Select>
        </Field>
      );
    case "multiselect": {
      const chosen = Array.isArray(value) ? value : [];
      return (
        <fieldset className={className} {...aria}>
          <legend className="text-sm font-medium text-ink">
            {f.label}
            {!f.required && <span className="ml-1.5 font-normal text-muted">(optional)</span>}
          </legend>
          {f.help && <p className="mt-1 text-sm text-graphite">{f.help}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {f.options.map((o) => (
              <label
                key={o}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-rule bg-card px-3 py-1.5 text-sm has-[:checked]:border-copper has-[:checked]:bg-copper-soft/40"
              >
                <input
                  type="checkbox"
                  name={inputName(f.key)}
                  value={o}
                  defaultChecked={chosen.includes(o)}
                  className="accent-copper"
                />
                {o}
              </label>
            ))}
          </div>
          {error && (
            <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
              {error}
            </p>
          )}
        </fieldset>
      );
    }
    case "dimensions": {
      const d = (
        value && typeof value === "object" && !Array.isArray(value) ? value : {}
      ) as Partial<Dimensions>;
      const parts = f.depth
        ? (["width", "height", "depth"] as const)
        : (["width", "height"] as const);
      return (
        <fieldset className={className} {...aria}>
          <legend className="text-sm font-medium text-ink">
            {f.label}
            {!f.required && <span className="ml-1.5 font-normal text-muted">(optional)</span>}
          </legend>
          {f.help && <p className="mt-1 text-sm text-graphite">{f.help}</p>}
          <div className="mt-2 flex flex-wrap items-end gap-2">
            {parts.map((part) => (
              <label key={part} className="w-28 text-xs text-graphite">
                {part[0].toUpperCase() + part.slice(1)}
                <Input
                  name={inputName(f.key, part)}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  defaultValue={d[part] ?? ""}
                  className="mt-1"
                />
              </label>
            ))}
            <label className="w-24 text-xs text-graphite">
              Unit
              <Select
                name={inputName(f.key, "unit")}
                defaultValue={d.unit ?? f.unit_options[0]}
                className="mt-1"
              >
                {f.unit_options.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </Select>
            </label>
          </div>
          {error && (
            <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
              {error}
            </p>
          )}
        </fieldset>
      );
    }
    case "boolean":
      return (
        <div className={className}>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              name={inputName(f.key)}
              value="yes"
              defaultChecked={value === true}
              className="mt-0.5 size-4 accent-copper"
              {...aria}
            />
            <span>
              <span className="font-medium text-ink">{f.label}</span>
              {f.help && <span className="block text-graphite">{f.help}</span>}
            </span>
          </label>
          {error && (
            <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
              {error}
            </p>
          )}
        </div>
      );
  }
}
