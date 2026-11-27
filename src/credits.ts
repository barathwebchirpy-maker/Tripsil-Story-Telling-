/**
 * Public asset attribution (rendered at /credits). Keep in sync with public/assets/LICENSES.md.
 * CC-BY items are legally required; CC0 items are credited as a courtesy.
 */
export interface Credit {
  asset: string;
  creator: string;
  source: string;
  licence: string;
  licenceUrl: string;
  required: boolean;
  modifications?: string;
}

const CC0 = { licence: "CC0 1.0 (public domain)", licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/", required: false };

export const CREDITS: Credit[] = [
  {
    asset: "“CarConcept” 3D vehicle model (interim benchmark vehicle)",
    creator: "Eric Chadwick / Darmstadt Graphics Group GmbH, based on “FREE Concept Car 004” by Unity Fan (CC0)",
    source: "https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept",
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    required: true,
    modifications:
      "Khronos and 3D Commerce logos removed from the licence plate and tyre sidewalls; alternate paint variants removed; repainted in Tripsil blue; small interior parts simplified; textures re-encoded (WebP) and geometry compressed for the web.",
  },
  { asset: "“Spaichingen Hill” HDRI (sky lighting and reflections)", creator: "Andreas Mischok", source: "https://polyhaven.com/a/spaichingen_hill", ...CC0, modifications: "Used at 1k resolution; sun disc reduced for image-based lighting." },
  { asset: "“Asphalt 04” road texture", creator: "Jenelle van Heerden, Sergej Majboroda", source: "https://polyhaven.com/a/asphalt_04", ...CC0, modifications: "Resized and WebP-encoded." },
  { asset: "“Tarred Gravel” shoulder texture", creator: "Dimitrios Savva", source: "https://polyhaven.com/a/tarred_gravel", ...CC0, modifications: "Resized and WebP-encoded." },
  { asset: "“Grass Ground” terrain texture", creator: "Charlotte Baglioni", source: "https://polyhaven.com/a/grass_ground", ...CC0, modifications: "Resized and WebP-encoded." },
  { asset: "“Bark Brown 02” bark texture", creator: "Rob Tuytel", source: "https://polyhaven.com/a/bark_brown_02", ...CC0, modifications: "Resized and WebP-encoded." },
  {
    asset: "“Island Tree 02” leaf scans",
    creator: "Rob Tuytel, Rico Cilliers",
    source: "https://polyhaven.com/a/island_tree_02",
    ...CC0,
    modifications: "Individual scanned leaves composited into foliage card textures.",
  },
  { asset: "“Grass Medium 02” grass scans", creator: "Rico Cilliers", source: "https://polyhaven.com/a/grass_medium_02", ...CC0, modifications: "Scanned blades composited into grass card textures." },
  { asset: "“Shrub 03” leaf scans", creator: "Rico Cilliers", source: "https://polyhaven.com/a/shrub_03", ...CC0, modifications: "Scanned leaves composited into shrub card textures." },
];
