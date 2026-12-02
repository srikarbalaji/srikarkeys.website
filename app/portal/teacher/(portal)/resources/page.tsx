import type { Metadata } from "next";
import { requireTeacherPortal } from "@/lib/auth";
import { teacherLibraryItems } from "@/lib/portal/teacher-library";
import { materialLabel } from "@/lib/admin/library";
import { EmptyState, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatShortDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Learning Resources · Teacher Portal",
  robots: { index: false, follow: false },
};

export default async function TeacherResourcesPage() {
  const { teacher } = await requireTeacherPortal();
  const resources = [
    ...teacherLibraryItems(teacher.id, "pdf"),
    ...teacherLibraryItems(teacher.id, "link"),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Learning Resources"
        description="Worksheets, theory notes, exam preparation and references available to your students."
      />

      <div className="mt-6">
        <Panel
          title={`${resources.length} resource${resources.length === 1 ? "" : "s"}`}
          description="Only published, non-archived items are listed."
        >
          {resources.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon="resources"
                title="No resources available"
                description="When an administrator publishes material for your courses, it appears here."
              />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {resources.map((item) => {
                const available = Boolean(item.fileId || item.url);
                const href = item.fileId
                  ? `/api/portal/files/${item.fileId}?download=1`
                  : item.url;
                return (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-start justify-between gap-3 px-5 py-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[0.9375rem] font-semibold text-ink">{item.title}</p>
                        <Badge tone={item.kind === "pdf" ? "peach" : "outline"}>
                          {item.kind === "pdf" ? "PDF" : "Link"}
                        </Badge>
                        {item.materialType && (
                          <Badge tone="outline">{materialLabel(item.materialType)}</Badge>
                        )}
                        {item.category && <Badge tone="peach">{item.category}</Badge>}
                      </div>
                      {item.description && (
                        <p className="mt-1 max-w-[70ch] text-[0.8125rem] leading-relaxed text-ink-muted">
                          {item.description}
                        </p>
                      )}
                      <p className="mt-1 text-[0.75rem] text-ink-muted">
                        {item.courseTitle ?? "Academy-wide"}
                        {item.level ? ` · ${item.level}` : ""} · {formatShortDate(item.createdAt)}
                      </p>
                    </div>
                    {available ? (
                      <a
                        href={href ?? "#"}
                        {...(item.fileId
                          ? {}
                          : { target: "_blank", rel: "noopener noreferrer" })}
                        className="inline-flex flex-none rounded-pill bg-brand/10 px-3.5 py-1.5 text-[0.8125rem] font-semibold text-brand-deep hover:bg-brand/15"
                      >
                        {item.fileId ? "Download" : "Open link"}
                      </a>
                    ) : (
                      <span className="inline-flex flex-none rounded-pill border border-line px-3.5 py-1.5 text-[0.8125rem] font-medium text-ink-muted">
                        Awaiting upload
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
