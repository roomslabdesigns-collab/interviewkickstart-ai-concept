import { Card } from "./Card";
import { PageHeader } from "./PageHeader";
import { Tag } from "./Tag";
import { ButtonLink } from "./Button";
import type { ModuleInfo } from "@/lib/modules";

export function ComingSoon({ module }: { module: ModuleInfo }) {
  return (
    <>
      <PageHeader eyebrow={`Module ${module.number}`} title={<b>{module.title}</b>} />
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
        <Card className="max-w-xl">
          <Tag tone="amber">Coming soon</Tag>
          <p className="mt-3 text-base text-ink">{module.description}</p>
          <div className="mt-5">
            <ButtonLink href="/course-advisor" variant="secondary">
              Try the Course Advisor
            </ButtonLink>
          </div>
        </Card>
      </div>
    </>
  );
}
