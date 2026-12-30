import type { ShapeTemplate } from './catalog'

// The built model and textures, file name -> URL. `no-inline` keeps each one a real file request
// (Vite would inline a small file as a data URL), so a failed load can happen, and be tested.
const modelFiles = import.meta.glob('../assets/models/*.glb', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
}) as Record<string, string>
const textureFiles = import.meta.glob('../assets/labels/*.ktx2', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
}) as Record<string, string>

const byFileName = (files: Record<string, string>) =>
  new Map<string, string>(Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]))

const models = byFileName(modelFiles)
const textures = byFileName(textureFiles)

export function modelUrl(shape: ShapeTemplate): string | undefined {
  return models.get(`${shape}.glb`)
}

/** The colour and finish textures built from a label file, e.g. `olive-oil-early-harvest.svg`. */
export function labelTextureUrls(labelFile: string): { color?: string; orm?: string } {
  const name = labelFile.replace(/\.svg$/, '')
  return { color: textures.get(`${name}.color.ktx2`), orm: textures.get(`${name}.orm.ktx2`) }
}

export function paperNormalUrl(): string | undefined {
  return textures.get('paper.normal.ktx2')
}
