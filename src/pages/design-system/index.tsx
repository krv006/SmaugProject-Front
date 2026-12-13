import { useState } from "react";
import {
  Check,
  Clock3,
  Monitor,
  Moon,
  Plus,
  Sun,
  TriangleAlert,
} from "lucide-react";
import { setTheme, useTheme } from "@/shared/theme";
import { formatNumber, formatDate } from "@/shared/lib/format";
import { chartTheme } from "@/shared/lib/chart-theme";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { Checkbox } from "@/shared/ui/checkbox";
import { Combobox } from "@/shared/ui/combobox";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { Switch } from "@/shared/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { Alert, DataState, NullValue } from "@/shared/ui/feedback";
import { Progress } from "@/shared/ui/progress";
import { Separator } from "@/shared/ui/separator";
import { Skeleton } from "@/shared/ui/skeleton";
import { ExampleChart } from "./charts";
import { Overlays } from "./overlays";

const rows = [
  ["Toshkent", 1248, 1482500.5, 96, "success"],
  ["Samarqand", 864, 962340, 82, "success"],
  ["Buxoro", 548, 624800, 64, "warning"],
  ["Andijon", 392, 412650, 48, "info"],
  ["Navoiy", 0, null, 0, "danger"],
] as const;
const states = {
  success: ["Tayyor", Check],
  warning: ["Kechikdi", Clock3],
  info: ["Jarayonda", Clock3],
  danger: ["Xato", TriangleAlert],
} as const;
const themes = [
  ["light", "Light", Sun],
  ["dark", "Dark", Moon],
  ["system", "System", Monitor],
] as const;

function DataExample() {
  const [density, setDensity] = useState<"standard" | "compact">("standard");
  return (
    <Card className="min-w-0 gap-3 p-4" data-testid="table-example">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title">Hududlar bo‘yicha savdo</h2>
        <div
          role="group"
          aria-label="Jadval zichligi"
          className="flex gap-1 rounded-md bg-elevated p-1"
          data-density="compact"
        >
          {(["standard", "compact"] as const).map((mode) => (
            <Button
              key={mode}
              aria-pressed={mode === density}
              variant="ghost"
              className="px-3 text-[13px] aria-pressed:bg-card aria-pressed:text-primary"
              onClick={() => setDensity(mode)}
            >
              {mode === "compact" ? "Compact" : "Standard"}
            </Button>
          ))}
        </div>
      </div>
      <Table
        density={density}
        aria-label="Hududlar bo‘yicha savdo"
        containerClassName="rounded-md border"
      >
        <TableHeader>
          <TableRow>
            <TableHead>Hudud</TableHead>
            <TableHead data-numeric>Buyurtmalar</TableHead>
            <TableHead data-numeric>Summa (UZS)</TableHead>
            <TableHead data-numeric>Bajarilishi</TableHead>
            <TableHead>Holat</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([name, count, sum, progress, status]) => {
            const [label, Icon] = states[status];
            return (
              <TableRow key={name}>
                <TableCell className="font-medium">{name}</TableCell>
                <TableCell data-numeric>{formatNumber(count, 0)}</TableCell>
                <TableCell data-numeric>
                  {sum == null ? <NullValue /> : formatNumber(sum)}
                </TableCell>
                <TableCell data-numeric>
                  <div className="flex items-center justify-end gap-2">
                    <Progress
                      aria-label={name}
                      value={progress}
                      className="h-1.5 w-16"
                    />
                    <span className="w-8">{progress}%</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={status}>
                    <Icon aria-hidden />
                    {label}
                  </Badge>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <div className="metadata flex justify-between text-muted-foreground">
        <span>5 qator</span>
        <span>
          {formatDate(new Date("2026-12-13T12:00:00Z"))} · Asia/Tashkent
        </span>
      </div>
    </Card>
  );
}

function Controls() {
  const [region, select] = useState("Toshkent");
  return (
    <Card className="p-4">
      <h2 className="section-title">Forma elementlari</h2>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => select("Toshkent")}>
          <Plus aria-hidden />
          Yangi savol
        </Button>
        <Button variant="secondary" onClick={() => select("")}>
          Tozalash
        </Button>
        <Button variant="ghost" onClick={() => select("Buxoro")}>
          Buxoro
        </Button>
        <Button variant="destructive" onClick={() => select("")}>
          O‘chirish
        </Button>
        <Button disabled>Saqlash</Button>
        <Button loading>Yuklanmoqda</Button>
      </div>
      <Separator />
      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-1">
          <Label htmlFor="name">Hisobot nomi</Label>
          <Input id="name" defaultValue="Oylik savdo" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="period">Davr</Label>
          <Select defaultValue="month">
            <SelectTrigger id="period" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">Shu oy</SelectItem>
              <SelectItem value="year">Shu yil</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <span className="form-label block">Hudud</span>
          <Combobox
            label="Hudud"
            placeholder="Hududni qidirish"
            emptyText="Hudud topilmadi"
            value={region}
            onChange={select}
            options={rows.map(([label]) => ({ value: label, label }))}
          />
        </div>
        <div className="col-span-2 space-y-1">
          <Label htmlFor="comment">Izoh</Label>
          <Textarea id="comment" placeholder="Qisqa tavsif kiriting" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="limit">Qatorlar soni</Label>
          <Input
            id="limit"
            aria-invalid
            aria-describedby="err"
            defaultValue="0"
          />
          <p id="err" className="metadata text-danger">
            Kamida 1 ta qator kiriting.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <Label>
          <Checkbox defaultChecked />
          Sarlavha
        </Label>
        <Label>
          <Switch defaultChecked />
          Kesh
        </Label>
        <RadioGroup
          aria-label="Ko‘rinish"
          className="flex gap-4"
          defaultValue="table"
        >
          <Label>
            <RadioGroupItem value="table" />
            Jadval
          </Label>
          <Label>
            <RadioGroupItem value="chart" />
            Grafik
          </Label>
        </RadioGroup>
      </div>
    </Card>
  );
}

function Foundations() {
  const { resolved } = useTheme();
  const [activeLabel, setActiveLabel] = useState(0);
  const { categorical, sequential } = chartTheme();
  const css = getComputedStyle(document.documentElement);
  return (
    <>
      <Card className="p-4">
        <h2 className="section-title">Semantik ranglar · {resolved}</h2>
        <div className="grid grid-cols-3 gap-2">
          {[
            "background",
            "surface",
            "elevated",
            "primary",
            "primary-hover",
            "primary-subtle",
            "foreground",
            "secondary-text",
            "muted-foreground",
            "border",
            "border-strong",
            "input",
            "success",
            "warning",
            "danger",
            "info",
            "disabled",
            "primary-foreground",
          ].map((name) => (
            <div
              key={name}
              className="flex items-center gap-2 rounded-md border p-2"
            >
              <span
                className="size-8 rounded-sm border"
                style={{ background: "var(--" + name + ")" }}
              />
              <div>
                <div className="form-label">{name}</div>
                <code className="text-muted-foreground">
                  {css.getPropertyValue("--" + name)}
                </code>
              </div>
            </div>
          ))}
        </div>
        {(
          [
            ["Categorical", categorical],
            ["Sequential", sequential],
          ] as const
        ).map(([name, colors]) => (
          <div key={name} className="space-y-2">
            <h3 className="component-title">{name}</h3>
            <div className="flex gap-2">
              {colors.map((color) => (
                <div key={color} className="flex-1 text-center">
                  <div
                    className="h-7 rounded-sm"
                    style={{ background: color }}
                  />
                  <code>{color}</code>
                </div>
              ))}
            </div>
          </div>
        ))}
      </Card>
      <Card className="p-4">
        <h2 className="section-title">Inter / JetBrains Mono</h2>
        <p className="page-title">Hududiy savdolar</p>
        <p className="section-title">Запросы и визуализации</p>
        <p className="component-title">Monthly sales performance</p>
        <p className="body-text">Ma’lumotlar manbasiga ulanishni tekshiring.</p>
        <p className="form-label">
          Время ожидания подключения к источнику данных
        </p>
        <p className="table-text">1 250 000,50 UZS · 13.12.2026</p>
        <p className="metadata text-muted-foreground">
          1 248 rows · 142 ms · Asia/Tashkent
        </p>
        <code className="rounded-md bg-elevated p-3">
          SELECT region, SUM(amount) FROM sales GROUP BY region
        </code>
        <Separator />
        <div className="grid grid-cols-3 gap-2" data-density="compact">
          {[
            "Ma’lumotlar manbasini yangilash",
            "Добавить источник данных",
            "Review connection settings",
          ].map((label, index) => (
            <Button
              key={label}
              aria-pressed={activeLabel === index}
              variant={activeLabel === index ? "default" : "secondary"}
              onClick={() => setActiveLabel(index)}
            >
              {label}
            </Button>
          ))}
        </div>
      </Card>
    </>
  );
}

export default function Showcase() {
  const { preference } = useTheme();
  return (
    <main className="mx-auto max-w-[1440px] space-y-5 p-8">
      <header className="flex items-center justify-between gap-4 rounded-lg border bg-surface px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-md bg-primary text-lg font-bold text-primary-foreground">
            S
          </span>
          <div>
            <h1 className="page-title">Smaug Precision</h1>
            <p className="form-label text-secondary-text">Dizayn tizimi</p>
          </div>
        </div>
        <div
          role="group"
          aria-label="Mavzu"
          className="flex gap-1 rounded-lg bg-elevated p-1"
        >
          {themes.map(([mode, label, Icon]) => (
            <Button
              key={mode}
              size="sm"
              variant="ghost"
              aria-pressed={mode === preference}
              className="aria-pressed:bg-surface aria-pressed:text-primary"
              onClick={() => setTheme(mode)}
            >
              <Icon aria-hidden />
              {label}
            </Button>
          ))}
        </div>
      </header>
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <DataExample />
        <Card className="min-w-0 p-4">
          <ExampleChart />
        </Card>
        <Controls />
        <Card className="p-4">
          <h2 className="section-title">Xabarlar va oynalar</h2>
          <Alert tone="success">Ma’lumotlar muvaffaqiyatli yangilandi.</Alert>
          <Alert tone="warning">
            Faqat o‘qish rejimi. O‘zgarishlar saqlanmaydi.
          </Alert>
          <Alert tone="danger">
            Ulanish vaqti tugadi. Qayta urinib ko‘ring.
          </Alert>
          <Separator />
          <Overlays />
        </Card>
        <Foundations />
      </div>
      <Card className="grid grid-cols-3 p-4">
        <DataState state="empty" title="Natijalar topilmadi" />
        <DataState state="loading" title="Ma’lumotlar yuklanmoqda">
          <Skeleton className="h-4 w-48" />
        </DataState>
        <DataState state="error" title="Ma’lumotlarni yuklab bo‘lmadi" />
      </Card>
    </main>
  );
}
