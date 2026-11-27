import { notFound } from "next/navigation";
import { ComingSoon } from "@/components/ComingSoon";
import { MODULES, getModule } from "@/lib/modules";

// Placeholder route for modules not built yet. Built modules have their own folder,
// which takes precedence over this dynamic segment.
export function generateStaticParams() {
  return MODULES.filter((m) => !m.built).map((m) => ({ module: m.slug }));
}

export const dynamicParams = false;

export default async function ModulePlaceholder({ params }: { params: Promise<{ module: string }> }) {
  const { module: slug } = await params;
  const mod = getModule(slug);
  if (!mod || mod.built) notFound();
  return <ComingSoon module={mod} />;
}
