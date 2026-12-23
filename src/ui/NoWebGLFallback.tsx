import { stageBackgroundCss } from '../brand/theme'

/** Stands in for the 3D stage when WebGL is missing or was lost. The panel keeps working beside it. */
export function NoWebGLFallback({ category }: { category: string }) {
  return (
    <div
      className="stage stage-fallback"
      style={{ background: stageBackgroundCss(category, 'var(--stage-center-x, 50%)') }}
    >
      <p className="fallback-note">The 3D view needs WebGL. You can still add this product to your cart.</p>
    </div>
  )
}
