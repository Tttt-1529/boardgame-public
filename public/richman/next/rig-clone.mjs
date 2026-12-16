// v1 models use named, rigid joint meshes without skin binding.
// Copy the transform hierarchy; share immutable geometry and materials.
export const clone=object=>object.clone(true);
