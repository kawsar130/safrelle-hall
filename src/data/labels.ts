// Label file name -> URL. The SVG files live in docs/ and are the single source of truth.
// `no-inline` keeps each label a real file request (Vite would inline small SVGs as data URLs),
// so a failed label load can happen, and be tested, the same way as with the real artwork.
const urls = import.meta.glob('../../docs/brand/assets/labels/*.svg', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
}) as Record<string, string>

const byFileName = new Map<string, string>(
  Object.entries(urls).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]),
)

export function labelUrl(fileName: string): string | undefined {
  return byFileName.get(fileName)
}
