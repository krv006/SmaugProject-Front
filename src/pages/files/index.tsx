import { useOutletContext, useParams } from "react-router-dom";
import type { Navigation } from "@/modules/navigation";
import { FileDetail, FileList } from "@/modules/files";
import { Wizard } from "@/modules/files";

export default function Files() {
  const nav = useOutletContext<Navigation>();
  const { id } = useParams();
  return (
    <main className="mx-auto max-w-[1160px] space-y-4 p-5 md:p-6">
      {nav.route === "upload" ? (
        <Wizard nav={nav} />
      ) : id ? (
        <FileDetail key={id} nav={nav} id={id} />
      ) : (
        <FileList nav={nav} />
      )}
    </main>
  );
}
