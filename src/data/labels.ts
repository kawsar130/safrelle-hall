// Label file name -> URL. The SVG files live in docs/ and are the single source of truth.
const urls = import.meta.glob('../../docs/brand/assets/labels/*.svg', {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>

const byFileName = new Map<string, string>(
  Object.entries(urls).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]),
)

export function labelUrl(fileName: string): string | undefined {
  return byFileName.get(fileName)
}
