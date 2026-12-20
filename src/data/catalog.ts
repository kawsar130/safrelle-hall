import raw from '../../docs/products/catalog.json'

const SHAPE_TEMPLATES = [
  'bottle-bordeaux',
  'bottle-champagne',
  'bottle-oil-square',
  'bottle-vinegar',
  'tin-round',
  'jar-round',
  'bar-sleeve',
  'box-gift',
] as const

export type ShapeTemplate = (typeof SHAPE_TEMPLATES)[number]

export type Variant = {
  id: string
  name: string
  label: string
  overrides: Record<string, string>
  colors?: { liquid?: string }
}

export type Product = {
  id: string
  name: string
  category: string
  shape: ShapeTemplate
  size_mm: Record<string, number>
  volume?: string
  weight?: string
  price_usd: number
  origin: string
  fact: string
  hero: boolean
  sizes_verified: boolean
  materials: Record<string, string>
  variants: Variant[]
}

export type Catalog = {
  brand: string
  currency: 'USD'
  products: Product[]
}

export class CatalogError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CatalogError'
  }
}

const HEX_COLOUR = /^#[0-9A-Fa-f]{6}$/

function fail(productId: string, problem: string): never {
  throw new CatalogError(`Product "${productId}": ${problem}`)
}

function validateProduct(p: Product): void {
  const id = String(p?.id)
  if (!SHAPE_TEMPLATES.includes(p.shape)) fail(id, `unknown shape "${String(p.shape)}"`)
  for (const [key, value] of Object.entries(p.size_mm ?? {})) {
    if (typeof value !== 'number' || !(value > 0)) fail(id, `size "${key}" must be a positive number`)
  }
  if (typeof p.price_usd !== 'number' || !(p.price_usd >= 0)) fail(id, 'price must be 0 or more')
  if (!Array.isArray(p.variants) || p.variants.length === 0) fail(id, 'needs at least one variant')
  const variantIds = new Set<string>()
  for (const v of p.variants) {
    if (variantIds.has(v.id)) fail(id, `duplicate variant id "${v.id}"`)
    variantIds.add(v.id)
    for (const [slot, colour] of Object.entries(v.colors ?? {})) {
      if (typeof colour !== 'string' || !HEX_COLOUR.test(colour)) {
        fail(id, `variant "${v.id}" colour "${slot}" must be a hex code like #AABBCC`)
      }
    }
  }
}

export function validateCatalog(input: unknown): Catalog {
  const catalog = input as Catalog
  if (!catalog || !Array.isArray(catalog.products)) {
    throw new CatalogError('Catalog: "products" must be a list')
  }
  const seen = new Set<string>()
  for (const p of catalog.products) {
    validateProduct(p)
    if (seen.has(p.id)) fail(p.id, 'duplicate product id')
    seen.add(p.id)
  }
  const heroes = catalog.products.filter((p) => p.hero)
  if (heroes.length !== 1) {
    throw new CatalogError(`Catalog: exactly one product must have hero true, found ${heroes.length}`)
  }
  return catalog
}

const catalog: Catalog = validateCatalog(raw)

export function getCatalog(): Catalog {
  return catalog
}

export function getProduct(id: string): Product {
  const product = catalog.products.find((p) => p.id === id)
  if (!product) throw new CatalogError(`Unknown product "${id}"`)
  return product
}

export function getHeroProduct(): Product {
  return catalog.products.find((p) => p.hero)!
}

export function getVariant(product: Product, variantId: string): Variant {
  const variant = product.variants.find((v) => v.id === variantId)
  if (!variant) throw new CatalogError(`Product "${product.id}": unknown variant "${variantId}"`)
  return variant
}

const priceFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function formatPrice(usd: number): string {
  return priceFormat.format(usd)
}
