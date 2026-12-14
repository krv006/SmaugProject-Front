import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { compileQuery, type CompileRequest } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/shared/ui/sheet";
import { useLabels } from "./labels";
import { Problem } from "@/core/query";

export type SqlHandoff = {
  data_source_id: string;
  sourceName: string;
  sql: string;
};

export function SqlPreview({
  query,
  permitted,
  canTransfer,
  sourceName,
  onClose,
  handoff,
}: {
  query: CompileRequest;
  permitted: boolean;
  canTransfer: boolean;
  sourceName: string;
  onClose: () => void;
  handoff: (value: SqlHandoff) => void;
}) {
  const { l, t } = useLabels();
  const compilation = useQuery({
    queryKey: ["query-compile", query],
    enabled: permitted,
    queryFn: ({ signal }) => compileQuery(query, { signal }),
    retry: false,
    gcTime: 0,
  });
  const sql = compilation.isSuccess ? compilation.data.sql : undefined;
  const [copyError, setCopyError] = useState(false);
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="w-full max-w-[min(100vw,640px)] gap-4 overflow-auto p-5 sm:max-w-[640px]">
        <SheetTitle>{l("sqlTitle")}</SheetTitle>
        <SheetDescription>{sourceName}</SheetDescription>
        {compilation.isPending && <p role="status">{t("loading")}</p>}
        {compilation.isError && (
          <Problem
            error={compilation.error}
            retry={() => void compilation.refetch()}
          />
        )}
        {sql !== undefined && (
          <>
            <pre
              className="max-h-[65vh] overflow-auto rounded-md border bg-muted p-4 font-mono text-xs leading-6"
              tabIndex={0}
            >
              {sql}
            </pre>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() =>
                  void navigator.clipboard.writeText(sql).then(
                    () => {
                      setCopyError(false);
                      toast.success(l("copied"));
                    },
                    () => setCopyError(true),
                  )
                }
              >
                {l("copy")}
              </Button>
              {canTransfer && (
                <Button
                  onClick={() =>
                    handoff({
                      data_source_id: query.data_source_id,
                      sourceName,
                      sql,
                    })
                  }
                >
                  {l("openSql")}
                </Button>
              )}
            </div>
            {canTransfer && (
              <p className="text-muted-foreground">{l("oneWay")}</p>
            )}
            {copyError && (
              <p role="alert" className="text-destructive">
                {l("failed")}
              </p>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
