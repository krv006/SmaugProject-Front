import { useOutletContext } from "react-router-dom";
import { DataExplorer } from "@/modules/data-explorer";
import type { Navigation } from "@/modules/navigation";

export default function ExplorerPage() {
  const nav = useOutletContext<Navigation>();
  return <DataExplorer nav={nav} />;
}
