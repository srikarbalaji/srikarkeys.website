import type { Metadata } from "next";
import Link from "next/link";
import { requireTeacherPortal } from "@/lib/auth";
import { teacherLibraryItems } from "@/lib/portal/teacher-library";
import { EmptyState, PageHeader, Panel } from "@/components/portal/Primitives";
import { Badge } from "@/components/ui/Badge";
import { formatShortDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Video Library · Teacher Portal",
  robots: { index: false, follow: false },
};

export default async function TeacherVideosPage() {
  const { teacher } = await requireTeacherPortal();
  const videos = teacherLibraryItems(teacher.id, "video");

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Video Library"
        description="Lesson recordings and demonstrations shared with you: academy-wide videos, your course groups and material tagged with your instruments."
      />

      <div className="mt-6">
        <Panel
          title={`${videos.length} video${videos.length === 1 ? "" : "s"}`}
          description="Only published, non-archived items are listed."
        >
          {videos.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon="video"
                title="No videos available"
                description="When an administrator publishes a video for your courses or instruments, it appears here."
              />
            </div>
          ) : (
            <ul className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {videos.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/portal/teacher/videos/${item.id}`}
                    className="flex h-full flex-col gap-2 rounded-card border border-line bg-white p-4 transition-colors hover:border-brand/40"
                  >
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={item.fileId || item.videoProvider ? "leaf" : "outline"}>
                        {item.fileId ? "Academy upload" : item.videoProvider ?? "Hosted"}
                      </Badge>
                      {item.category && <Badge tone="peach">{item.category}</Badge>}
                    </span>
                    <span className="font-display text-[1.0625rem] font-semibold leading-snug text-ink">
                      {item.title}
                    </span>
                    {item.description && (
                      <span className="line-clamp-2 text-[0.8125rem] leading-relaxed text-ink-muted">
                        {item.description}
                      </span>
                    )}
                    <span className="mt-auto text-[0.75rem] text-ink-muted">
                      {item.courseTitle ?? "Academy-wide"}
                      {item.level ? ` · ${item.level}` : ""} · {formatShortDate(item.createdAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
