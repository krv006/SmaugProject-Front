import {
  refs,
  resolve,
  isNumber,
  isDimension,
  type Field,
  type Dataset,
  type Settings,
} from "@/core/visualization";
import { useVizLabels } from "../../model/labels";
import { Select } from "./controls";
import { TableSettings } from "./table-settings";

export function DataSettings({
  columns,
  settings,
  update,
}: {
  columns: Dataset["columns"];
  settings: Settings;
  update: (settings: Settings) => void;
}) {
  const { l } = useVizLabels();
  const fields = refs(columns);
  const { variant, mapping } = settings;
  if (variant === "table")
    return (
      <TableSettings columns={columns} settings={settings} update={update} />
    );
  const set = (patch: Partial<Settings["mapping"]>) =>
    update({ ...settings, mapping: { ...mapping, ...patch } });
  const select = (
    label: string,
    current: Field | undefined,
    change: (field?: Field) => void,
    check: (type: Dataset["columns"][number]["type"]) => boolean,
    exclude: (Field | undefined)[] = [],
  ) => {
    const selected = resolve(columns, current);
    const omitted = new Set(exclude.map((field) => resolve(columns, field)));
    const valid = (index: number) =>
      index >= 0 && check(columns[index].type) && !omitted.has(index);
    return (
      <Select
        label={label}
        value={valid(selected) ? String(selected) : current ? "missing" : ""}
        change={(value) => change(value ? fields[Number(value)] : undefined)}
      >
        <option value="">{l("choose")}</option>
        {current && !valid(selected) && (
          <option disabled value="missing">
            {current.name} · {l("missingField")}
          </option>
        )}
        {fields.map(
          (field, index) =>
            valid(index) && (
              <option key={index} value={index}>
                {field.name}
                {field.index !== undefined
                  ? " (" + (field.index + 1) + ")"
                  : ""}
              </option>
            ),
        )}
      </Select>
    );
  };
  const multiple = [
    "vertical",
    "horizontal",
    "stacked_bar",
    "line",
    "area",
  ].includes(variant);
  return (
    <>
      {variant !== "kpi" &&
        select(
          l(
            variant === "pivot"
              ? "row"
              : variant === "horizontal"
                ? "categoryY"
                : "category",
          ),
          mapping.x,
          (x) => set({ x }),
          isDimension,
          [mapping.series, mapping.pivotColumn],
        )}
      {variant === "pivot" &&
        select(
          l("column"),
          mapping.pivotColumn,
          (pivotColumn) => set({ pivotColumn }),
          isDimension,
          [mapping.x],
        )}
      {multiple &&
        select(
          l("series"),
          mapping.series,
          (series) => set({ series }),
          isDimension,
          [mapping.x],
        )}
      {mapping.measures.map((field, index) => (
        <div key={index}>
          {select(
            l("measure") + (multiple ? " " + (index + 1) : ""),
            field,
            (replacement) =>
              set({
                measures: mapping.measures.flatMap((item, i) =>
                  i === index ? (replacement ? [replacement] : []) : [item],
                ),
              }),
            isNumber,
            mapping.measures.filter((_, i) => i !== index),
          )}
        </div>
      ))}
      {variant === "kpi" &&
        select(
          l("comparison"),
          mapping.comparison,
          (comparison) => set({ comparison }),
          isNumber,
          mapping.measures,
        )}
      {(!mapping.measures.length ||
        (multiple && mapping.measures.length < 16)) &&
        select(
          l(mapping.measures.length ? "addMeasure" : "measure"),
          undefined,
          (field) => field && set({ measures: [...mapping.measures, field] }),
          isNumber,
          mapping.measures,
        )}
    </>
  );
}
