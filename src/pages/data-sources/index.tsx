import { useState } from "react";
import {
  generatePath,
  Link,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { paths, type Navigation } from "@/modules/navigation";
import {
  SourceList,
  SourceDetail,
  Picker,
  Connection,
  Permissions,
  DeleteSource,
  SavedTest,
  external,
  refresh,
  track,
  remember,
  useLabels,
  type Engine,
  type Manage,
  type Source,
} from "@/modules/data-sources";
import type { DataSourceSaved } from "@/shared/api";
const url = (id: string) => generatePath(paths.source, { id });
export default function Sources() {
  const { route, sources } = useOutletContext<Navigation>();
  const { id } = useParams();
  const { l, t } = useLabels();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [engine, pick] = useState<Engine>();
  const [modal, set] = useState<{
    action: Parameters<Manage["open"]>[0];
    s: Source;
  }>();
  const open: Manage["open"] = (action, s) => set({ action, s });
  const close = () => {
    set(undefined);
    if (route === "connect") void navigate(paths.sources, { replace: true });
  };
  function saved(data: DataSourceSaved) {
    if (data.sync_job_id) track(client, data.id, data.sync_job_id);
    const check = data.check;
    if (check && external(data)) remember(client, data, check);
    refresh(client, data.id);
    set(undefined);
    toast.success(l("saved"));
    if (!id) void navigate(url(data.id), { replace: route === "connect" });
  }
  return (
    <main className="mx-auto max-w-[1160px] space-y-5 p-6">
      {id ? (
        <SourceDetail id={id} explorer={paths.explorer} open={open} />
      ) : (
        <SourceList
          sources={sources}
          open={open}
          connect={paths.connect}
          url={url}
        />
      )}
      {!id && (
        <p className="text-xs text-secondary-text">
          {l("fileNote")}{" "}
          <Link className="text-primary hover:underline" to={paths.upload}>
            {t("upload")} →
          </Link>
        </p>
      )}
      {route === "connect" &&
        (engine ? (
          <Connection engine={engine} close={close} saved={saved} />
        ) : (
          <Picker pick={pick} close={close} />
        ))}
      {modal?.action === "edit" && (
        <Connection
          engine={modal.s.engine}
          source={modal.s}
          close={close}
          saved={saved}
        />
      )}
      {modal?.action === "test" && <SavedTest s={modal.s} close={close} />}
      {modal?.action === "grants" && (
        <Permissions source={modal.s} close={close} />
      )}
      {modal?.action === "remove" && (
        <DeleteSource
          source={modal.s}
          close={close}
          deleted={() => {
            close();
            if (id) void navigate(paths.sources, { replace: true });
          }}
        />
      )}
    </main>
  );
}
