import { useParams } from "react-router-dom";
import { DskStoreEditorView } from "@/routePages";

const EditorRouteWrapper = () => {
  const { slug } = useParams<{ slug: string }>();
  if (!slug) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[color:var(--vs-color-neutral-100)] text-xs text-[color:var(--vs-color-neutral-600)]">
        Identifiant de boutique manquant
      </div>
    );
  }
  return <DskStoreEditorView slug={slug} />;
};

export default EditorRouteWrapper;
