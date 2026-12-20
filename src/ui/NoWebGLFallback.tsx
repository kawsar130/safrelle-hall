import { stageBackground } from '../brand/theme'

/** Stands in for the 3D stage when WebGL is missing or was lost. The panel keeps working beside it. */
export function NoWebGLFallback({ category }: { category: string }) {
  const { inner, outer } = stageBackground(category)
  return (
    <div
      className="stage stage-fallback"
      style={{ background: `radial-gradient(circle at 50% 45%, ${inner}, ${outer} 75%)` }}
    >
      <p className="fallback-note">
        The 3D view needs WebGL. You can still add this product to your cart.
      </p>
    </div>
  )
}
