export const PROFILE_CATALOG = {
  adult_male: { label: 'Erwachsener Mann', root: './models/adult_male', status: 'mixed' },
  adult_female: { label: 'Erwachsene Frau', root: './models/adult_male/adult_female', status: 'partial' },
  infant: { label: 'Säugling', root: './models/infant', status: 'schematic' },
  neonate: { label: 'Neugeborenes', root: './models/neonate', status: 'schematic' }
};

export function profileCatalog(profileId) {
  return PROFILE_CATALOG[profileId] || PROFILE_CATALOG.adult_male;
}

export function modelPath(profileId, boneId) {
  return `${profileCatalog(profileId).root}/${boneId}.glb`;
}
