// The dresses from the old app. The names are placeholders until Alicia
// chooses her own.
const dress = (id, name, occasion, fabrics, photos) => ({
  id,
  published: true,
  edit: null,
  live: {
    name,
    occasion,
    fabrics,
    about: "",
    consent: true,
    photos: Array.from(
      { length: photos },
      (_, i) => `/dresses/${id}-${i + 1}.jpg`,
    ),
  },
});
export const firstDresses = [
  dress(
    "copper-satin-gown",
    "Copper satin gown",
    "Matric",
    "Zara satin, diamante",
    3,
  ),
  dress(
    "tulle-sleeve-wedding-gown",
    "Lace gown with tulle sleeves",
    "Bridal",
    "Beaded lace, satin, tulle",
    4,
  ),
  dress("black-lace-gown", "Black lace gown", "Matric", "Lace", 3),
  dress("royal-blue-gown", "Royal blue gown", "Matric", "Lace, Bon Bon", 3),
  dress(
    "vintage-satin-dress",
    "Vintage satin dress",
    "Matric",
    "Armani satin, beaded bodice",
    1,
  ),
  dress(
    "lilac-organza-gown",
    "Lilac organza gown",
    "Matric",
    "Satin, organza, chiffon",
    1,
  ),
  dress(
    "emerald-satin-gown",
    "Emerald satin gown",
    "Matric",
    "Zara satin, diamante",
    3,
  ),
  dress("rose-lace-gown", "Rose lace gown", "Matric", "Lace, satin, tulle", 3),
  dress(
    "emerald-lace-gown",
    "Emerald lace gown",
    "Matric",
    "Lace, satin lining",
    2,
  ),
  dress(
    "layered-tulle-wedding-gown",
    "Layered tulle wedding gown",
    "Bridal",
    "Bridal lace, satin, tulle",
    1,
  ),
  dress(
    "coral-bridesmaid-dresses",
    "Coral bridesmaid dresses",
    "Bridal",
    "Bon Bon",
    1,
  ),
];
