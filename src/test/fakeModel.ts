import * as THREE from 'three'

/** A stand-in for a loaded model file: a group with one empty mesh per name. */
export const fakeModel = (names = ['glass', 'liquid', 'label', 'cap']) => {
  const g = new THREE.Group()
  names.forEach((n) => {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial())
    m.name = n
    g.add(m)
  })
  return g
}
