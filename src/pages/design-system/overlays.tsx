import { toast } from "sonner";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/shared/ui/dialog";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogFooter,
} from "@/shared/ui/alert-dialog";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetHeader,
} from "@/shared/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/shared/ui/dropdown-menu";
import { Popover, PopoverTrigger, PopoverContent } from "@/shared/ui/popover";
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/shared/ui/tooltip";
import { ScrollArea } from "@/shared/ui/scroll-area";

export function Overlays() {
  return (
    <div className="flex flex-wrap gap-2">
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="secondary">Dialog</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>O‘zgarishlarni saqlash</DialogTitle>
          <DialogDescription>
            Tanlangan ko‘rinish shu oynada qo‘llanadi.
          </DialogDescription>
          <DialogClose asChild>
            <Button>Yopish</Button>
          </DialogClose>
        </DialogContent>
      </Dialog>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="danger-subtle">Tasdiqlash</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle>O‘zgarishlar bekor qilinsinmi?</AlertDialogTitle>
          <AlertDialogDescription>
            Saqlanmagan o‘zgarishlar yo‘qoladi.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Qolish</AlertDialogCancel>
            <AlertDialogAction variant="destructive">
              Bekor qilish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="secondary">Yon panel</Button>
        </SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Hududlar</SheetTitle>
            <SheetDescription>Tanlangan hududlar ro‘yxati</SheetDescription>
          </SheetHeader>
          <ScrollArea className="h-32 px-4">
            {[
              "Toshkent",
              "Buxoro",
              "Andijon",
              "Samarqand",
              "Navoiy",
              "Xorazm",
            ].map((region) => (
              <p key={region} className="border-b py-2">
                {region}
              </p>
            ))}
          </ScrollArea>
        </SheetContent>
      </Sheet>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="secondary">Popover</Button>
        </PopoverTrigger>
        <PopoverContent aria-label="Vaqt mintaqasi">
          Asia/Tashkent · UTC+5
        </PopoverContent>
      </Popover>
      <Button
        variant="secondary"
        onClick={() => toast.success("O‘zgarishlar saqlandi")}
      >
        Toast
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="icon" aria-label="Amallar">
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => toast.info("Standart ko‘rinish")}>
            Standart ko‘rinish
          </DropdownMenuItem>
          <DropdownMenuItem disabled>Arxivlash</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost">Tooltip</Button>
          </TooltipTrigger>
          <TooltipContent>Tanlangan qatorlar soni</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
