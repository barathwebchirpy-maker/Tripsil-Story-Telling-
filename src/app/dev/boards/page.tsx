import { notFound } from "next/navigation";
import BoardsGallery from "./BoardsGallery";

/**
 * Development-only QA gallery (TRIPSIL_CONTENT_MOTION_MASTER §5, optional asset preview): the seven
 * neutral previews and completed board compositions at design size. Not linked anywhere; disabled in
 * production unless TRIPSIL_DEV_PAGES=1 (used by tools/ui-crops/capture-previews.mjs).
 */
export const dynamic = "force-dynamic";
export const metadata = { title: "Board gallery (dev)", robots: { index: false, follow: false } };

export default function Page() {
  if (process.env.NODE_ENV === "production" && process.env.TRIPSIL_DEV_PAGES !== "1") notFound();
  return <BoardsGallery />;
}
