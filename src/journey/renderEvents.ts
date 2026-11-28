/** Window event carrying render-health notices from the 3D scene (RenderGuard) to the DOM (RenderNotice). */
export const RENDER_EVENT = "tripsil:render";
export type RenderNoticeKind = "lost" | "restored" | "poor";
