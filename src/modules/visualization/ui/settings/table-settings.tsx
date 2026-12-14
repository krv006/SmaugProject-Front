import { ArrowDown, ArrowUp } from "lucide-react";
import {
  refs,
  resolve,
  type Dataset,
  type Settings,
} from "@/core/visualization";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useVizLabels } from "../../model/labels";
import { Select, Text, Toggle } from "./controls";

export function TableSettings({
  columns,
  settings,
  update,
}: {
  columns: Dataset["columns"];
  settings: Settings;
  update: (settings: Settings) => void;
}) {
  const { l } = useVizLabels();
  const configured = new Set(
    settings.table.map(({ field }) => resolve(columns, field)),
  );
  const table: Settings["table"] = [
    ...settings.table,
    ...refs(columns).flatMap((field, index) =>
      configured.has(index)
        ? []
        : [{ field, hidden: false, label: "", align: "auto" as const }],
    ),
  ];
  const patch = (index: number, value: Partial<Settings["table"][number]>) =>
    update({
      ...settings,
      table: table.map((item, i) =>
        i === index ? { ...item, ...value } : item,
      ),
    });
  const move = (index: number, direction: number) => {
    const next = [...table];
    [next[index], next[index + direction]] = [
      next[index + direction],
      next[index],
    ];
    update({ ...settings, table: next });
  };
  return (
    <div className="space-y-2">
      <h3 className="font-medium">{l("columns")}</h3>
      {table.map((item, index) => {
        const col = columns[resolve(columns, item.field)];
        return (
          <details
            key={JSON.stringify(item.field)}
            className="rounded-md border p-2"
          >
            <summary className="cursor-pointer break-all font-mono text-xs">
              {item.field.name}
              {item.field.index !== undefined
                ? " (" + (item.field.index + 1) + ")"
                : ""}
            </summary>
            <div className="mt-3 space-y-2">
              {col ? (
                <>
                  <div className="flex justify-between gap-2">
                    <Toggle
                      label={l("visible")}
                      value={!item.hidden}
                      change={(value) => patch(index, { hidden: !value })}
                      disabled={
                        !item.hidden &&
                        table.filter((column) => !column.hidden).length === 1
                      }
                    />
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={index === 0}
                        aria-label={l("up")}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={index === table.length - 1}
                        aria-label={l("down")}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowDown />
                      </Button>
                    </div>
                  </div>
                  <Text
                    label={l("label")}
                    value={item.label}
                    change={(label) => patch(index, { label })}
                  />
                  <Select
                    label={l("alignment")}
                    value={item.align}
                    change={(align) =>
                      patch(index, { align: align as typeof item.align })
                    }
                  >
                    {(["auto", "left", "center", "right"] as const).map(
                      (align) => (
                        <option key={align} value={align}>
                          {l(align)}
                        </option>
                      ),
                    )}
                  </Select>
                  {col.type === "number" && (
                    <>
                      <Toggle
                        label={l("rule")}
                        value={!!item.rule}
                        change={(value) =>
                          patch(index, {
                            rule: value
                              ? { operator: "gte", value: 0 }
                              : undefined,
                          })
                        }
                      />
                      {item.rule && (
                        <div className="grid grid-cols-2 gap-2">
                          <Select
                            label={l("rule")}
                            value={item.rule.operator}
                            change={(operator) =>
                              patch(index, {
                                rule: {
                                  operator: operator as "gte" | "lte",
                                  value: item.rule!.value,
                                },
                              })
                            }
                          >
                            <option value="gte">≥</option>
                            <option value="lte">≤</option>
                          </Select>
                          <label className="grid gap-1.5">
                            {l("threshold")}
                            <Input
                              type="number"
                              step="any"
                              value={item.rule.value}
                              onChange={(e) => {
                                if (Number.isFinite(e.target.valueAsNumber))
                                  patch(index, {
                                    rule: {
                                      operator: item.rule!.operator,
                                      value: e.target.valueAsNumber,
                                    },
                                  });
                              }}
                            />
                          </label>
                        </div>
                      )}
                    </>
                  )}
                </>
              ) : (
                <Button
                  variant="outline"
                  onClick={() =>
                    update({
                      ...settings,
                      table: table.filter((_, i) => i !== index),
                    })
                  }
                >
                  {l("reset")}
                </Button>
              )}
            </div>
          </details>
        );
      })}
    </div>
  );
}
