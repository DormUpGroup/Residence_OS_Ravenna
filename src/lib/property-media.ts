import type { Locale, RoomType } from "@/lib/types";

export type MediaCategory = "brand" | "property" | "room" | "apartment" | "facility";

export type PropertyMediaId =
  | "logo"
  | "property-hero"
  | "social-plaza"
  | "corridor"
  | "lounge"
  | "single-room"
  | "single-room-alt"
  | "single-bathroom"
  | "twin-room"
  | "twin-room-alt"
  | "twin-bathroom"
  | "apartment-kitchen"
  | "kitchen-detail"
  | "apartment-door"
  | "study-room"
  | "study-room-alt"
  | "coffee-area"
  | "wayfinding"
  | "laundry";

export type PropertyMedia = {
  id: PropertyMediaId;
  /** Optimized file served by the prototype. */
  src: string;
  /** Original download, kept locally beside the optimized file. */
  originalSrc: string;
  width: number;
  height: number;
  alt: { it: string; en: string };
  sourceUrl: string;
  source: string;
  attribution: string;
  category: MediaCategory;
  roomTypes: RoomType[];
  /** Not a verified photograph of this residence. Do not show as evidence. */
  illustrative: boolean;
};

const BASE = "/images/via-marconi";

function asset(
  id: PropertyMediaId,
  file: string,
  width: number,
  height: number,
  fields: Omit<PropertyMedia, "id" | "src" | "originalSrc" | "width" | "height" | "roomTypes" | "illustrative"> & {
    roomTypes?: RoomType[];
    illustrative?: boolean;
    optimized?: boolean;
  },
): PropertyMedia {
  const stem = file.replace(/\.(png|jpe?g|webp)$/i, "");
  const optimized = fields.optimized !== false && !file.endsWith(".png");
  return {
    id,
    src: `${BASE}/${optimized ? `${stem}.webp` : file}`,
    originalSrc: `${BASE}/${file}`,
    width,
    height,
    alt: fields.alt,
    sourceUrl: fields.sourceUrl,
    source: fields.source,
    attribution: fields.attribution,
    category: fields.category,
    roomTypes: fields.roomTypes ?? [],
    illustrative: fields.illustrative ?? false,
  };
}

const OFFICINA = "Gianluca Gasperoni / Officina Meme Architetti";
const SITE = "Via Marconi — A Student Place / LeMatite";
const EDITORIAL = "Ravenna e Dintorni";

export const PROPERTY_MEDIA: Record<PropertyMediaId, PropertyMedia> = {
  logo: asset("logo", "logo.png", 500, 170, {
    optimized: false,
    alt: {
      it: "Logo Via Marconi — A Student Place",
      en: "Via Marconi — A Student Place logo",
    },
    sourceUrl:
      "https://astudentplace.com/wp-content/uploads/2026/09/marconi-a-student-place-logo-dark.png",
    source: "https://astudentplace.com/",
    attribution: SITE,
    category: "brand",
  }),
  "property-hero": asset("property-hero", "property-hero.jpg", 1024, 819, {
    alt: {
      it: "Spazio comune con lucernario e seduta, Via Marconi — A Student Place, Ravenna",
      en: "Common space with a skylight and seating, Via Marconi — A Student Place, Ravenna",
    },
    sourceUrl:
      "https://officinameme.com/wp-content/uploads/2025/11/officina-meme-architetti-ViaMarconiaStudentPlace-Ravenna-04-1024x819.jpg",
    source: "https://officinameme.com/progetti/via-marconi-a-student-place/",
    attribution: OFFICINA,
    category: "property",
  }),
  "social-plaza": asset("social-plaza", "social-plaza.jpg", 1200, 801, {
    alt: {
      it: "Social plaza: spazio comune interno con tavolo e corridoio, Via Marconi, Ravenna",
      en: "Social plaza: indoor common space with a table and corridor, Via Marconi, Ravenna",
    },
    sourceUrl: "https://www.ravennaedintorni.it/wp-content/uploads/2025/12/viamarconi2.jpg",
    source: "https://www.ravennaedintorni.it/",
    attribution: EDITORIAL,
    category: "facility",
  }),
  corridor: asset("corridor", "corridor.jpg", 1024, 819, {
    alt: {
      it: "Corridoio della residenza con porte numerate, Via Marconi, Ravenna",
      en: "Residence corridor with numbered doors, Via Marconi, Ravenna",
    },
    sourceUrl:
      "https://officinameme.com/wp-content/uploads/2025/11/officina-meme-architetti-ViaMarconiaStudentPlace-Ravenna-05-1024x819.jpg",
    source: "https://officinameme.com/progetti/via-marconi-a-student-place/",
    attribution: OFFICINA,
    category: "facility",
  }),
  lounge: asset("lounge", "lounge.jpg", 819, 1024, {
    alt: {
      it: "Seduta della lounge negli spazi comuni, Via Marconi, Ravenna",
      en: "Lounge seating in the common spaces, Via Marconi, Ravenna",
    },
    sourceUrl:
      "https://officinameme.com/wp-content/uploads/2025/11/officina-meme-architetti-ViaMarconiaStudentPlace-Ravenna-08-819x1024.jpg",
    source: "https://officinameme.com/progetti/via-marconi-a-student-place/",
    attribution: OFFICINA,
    category: "facility",
  }),
  "single-room": asset("single-room", "single-room.jpg", 600, 600, {
    alt: {
      it: "Anteprima della tipologia camera singola, Via Marconi, Ravenna. Non è una camera numerata specifica.",
      en: "Single-room type preview, Via Marconi, Ravenna. Not a specific numbered room.",
    },
    sourceUrl:
      "https://astudentplace.com/wp-content/uploads/2026/09/via-marconi-a-student-place-appartamento-tipo-1-dettaglio-1-1.jpg",
    source: "https://astudentplace.com/",
    attribution: SITE,
    category: "room",
    roomTypes: ["single"],
  }),
  "single-room-alt": asset("single-room-alt", "single-room-alt.jpg", 600, 600, {
    alt: {
      it: "Altra vista della tipologia camera singola, Via Marconi, Ravenna",
      en: "Another view of the single-room type, Via Marconi, Ravenna",
    },
    sourceUrl:
      "https://astudentplace.com/wp-content/uploads/2026/09/via-marconi-a-student-place-appartamento-tipo-1-dettaglio-2-2.jpg",
    source: "https://astudentplace.com/",
    attribution: SITE,
    category: "room",
    roomTypes: ["single"],
  }),
  "single-bathroom": asset("single-bathroom", "single-bathroom.jpg", 600, 600, {
    alt: {
      it: "Bagno della tipologia appartamento 1, Via Marconi, Ravenna",
      en: "Bathroom of apartment type 1, Via Marconi, Ravenna",
    },
    sourceUrl: "https://astudentplace.com/wp-content/uploads/2026/09/tipo-1-3.jpg",
    source: "https://astudentplace.com/",
    attribution: SITE,
    category: "room",
    roomTypes: ["single"],
  }),
  "twin-room": asset("twin-room", "twin-room.jpg", 1200, 801, {
    alt: {
      it: "Anteprima della tipologia camera doppia, Via Marconi, Ravenna. Non è una camera numerata specifica.",
      en: "Twin-room type preview, Via Marconi, Ravenna. Not a specific numbered room.",
    },
    sourceUrl: "https://www.ravennaedintorni.it/wp-content/uploads/2025/12/viamarconi3.jpg",
    source: "https://www.ravennaedintorni.it/",
    attribution: EDITORIAL,
    category: "room",
    roomTypes: ["twin"],
  }),
  "twin-room-alt": asset("twin-room-alt", "twin-room-alt.jpg", 600, 600, {
    alt: {
      it: "Altra vista della tipologia camera doppia, Via Marconi, Ravenna",
      en: "Another view of the twin-room type, Via Marconi, Ravenna",
    },
    sourceUrl:
      "https://astudentplace.com/wp-content/uploads/2026/09/via-marconi-a-student-place-appartamento-tipo-2-dettaglio-1.jpg",
    source: "https://astudentplace.com/",
    attribution: SITE,
    category: "room",
    roomTypes: ["twin"],
  }),
  "twin-bathroom": asset("twin-bathroom", "twin-bathroom.jpg", 600, 600, {
    alt: {
      it: "Bagno della tipologia appartamento 2, Via Marconi, Ravenna",
      en: "Bathroom of apartment type 2, Via Marconi, Ravenna",
    },
    sourceUrl: "https://astudentplace.com/wp-content/uploads/2026/09/tipo-2-2-1.jpg",
    source: "https://astudentplace.com/",
    attribution: SITE,
    category: "room",
    roomTypes: ["twin"],
  }),
  "apartment-kitchen": asset("apartment-kitchen", "apartment-kitchen.jpg", 1200, 801, {
    alt: {
      it: "Cucina di appartamento, anteprima della tipologia, Via Marconi, Ravenna",
      en: "Apartment kitchen, room-type preview, Via Marconi, Ravenna",
    },
    sourceUrl: "https://www.ravennaedintorni.it/wp-content/uploads/2025/12/viamarconi4.jpg",
    source: "https://www.ravennaedintorni.it/",
    attribution: EDITORIAL,
    category: "apartment",
    roomTypes: ["single", "twin"],
  }),
  "kitchen-detail": asset("kitchen-detail", "kitchen-detail.jpg", 1024, 819, {
    alt: {
      it: "Dettaglio cucina, Via Marconi, Ravenna",
      en: "Kitchen detail, Via Marconi, Ravenna",
    },
    sourceUrl:
      "https://officinameme.com/wp-content/uploads/2025/11/officina-meme-architetti-ViaMarconiaStudentPlace-Ravenna-10-1024x819.jpg",
    source: "https://officinameme.com/progetti/via-marconi-a-student-place/",
    attribution: OFFICINA,
    category: "apartment",
  }),
  "apartment-door": asset("apartment-door", "apartment-door.jpg", 600, 600, {
    alt: {
      it: "Porta di appartamento, tipologia 1, Via Marconi, Ravenna",
      en: "Apartment door, type 1, Via Marconi, Ravenna",
    },
    sourceUrl: "https://astudentplace.com/wp-content/uploads/2026/09/tipo-1-2.jpg",
    source: "https://astudentplace.com/",
    attribution: SITE,
    category: "apartment",
    roomTypes: ["single"],
  }),
  "study-room": asset("study-room", "study-room.jpg", 1024, 819, {
    alt: {
      it: "Aula studio con lucernario, Via Marconi, Ravenna",
      en: "Study room with a skylight, Via Marconi, Ravenna",
    },
    sourceUrl:
      "https://officinameme.com/wp-content/uploads/2025/11/officina-meme-architetti-ViaMarconiaStudentPlace-Ravenna-11-1024x819.jpg",
    source: "https://officinameme.com/progetti/via-marconi-a-student-place/",
    attribution: OFFICINA,
    category: "facility",
  }),
  "study-room-alt": asset("study-room-alt", "study-room-alt.jpg", 800, 690, {
    alt: {
      it: "Altra vista dell'aula studio, Via Marconi, Ravenna",
      en: "Another view of the study room, Via Marconi, Ravenna",
    },
    sourceUrl:
      "https://astudentplace.com/wp-content/uploads/2026/09/via-marconi-a-student-place-aula-studio.jpg",
    source: "https://astudentplace.com/",
    attribution: SITE,
    category: "facility",
  }),
  "coffee-area": asset("coffee-area", "coffee-area.jpg", 800, 1086, {
    alt: {
      it: "Area caffè e pausa negli spazi comuni, Via Marconi, Ravenna",
      en: "Coffee and break area in the common spaces, Via Marconi, Ravenna",
    },
    sourceUrl: "https://astudentplace.com/wp-content/uploads/2026/09/foto-5.jpg",
    source: "https://astudentplace.com/",
    attribution: SITE,
    category: "facility",
  }),
  wayfinding: asset("wayfinding", "wayfinding.jpg", 800, 1086, {
    alt: {
      it: "Segnaletica interna di Via Marconi — A Student Place",
      en: "Interior wayfinding at Via Marconi — A Student Place",
    },
    sourceUrl: "https://astudentplace.com/wp-content/uploads/2026/09/foto-4.jpg",
    source: "https://astudentplace.com/",
    attribution: SITE,
    category: "facility",
  }),
  laundry: asset("laundry", "laundry.jpg", 800, 775, {
    illustrative: true,
    alt: {
      it: "Immagine illustrativa di lavanderia, non verificata come fotografia della residenza",
      en: "Illustrative laundry image, not verified as a photograph of this residence",
    },
    sourceUrl: "https://astudentplace.com/wp-content/uploads/2026/09/Lavanderia.jpg",
    source: "https://astudentplace.com/",
    attribution: SITE,
    category: "facility",
  }),
};

const SINGLE_GALLERY: PropertyMediaId[] = [
  "single-room",
  "single-room-alt",
  "single-bathroom",
  "apartment-kitchen",
];

const TWIN_GALLERY: PropertyMediaId[] = [
  "twin-room",
  "twin-room-alt",
  "twin-bathroom",
  "apartment-kitchen",
];

export function getPropertyMedia(id: PropertyMediaId): PropertyMedia {
  return PROPERTY_MEDIA[id];
}

export function mediaAlt(id: PropertyMediaId, locale: Locale): string {
  return PROPERTY_MEDIA[id].alt[locale];
}

/** Representative photo for a room type. Never a specific numbered apartment. */
export function getRoomPreview(roomType: RoomType): PropertyMedia {
  return PROPERTY_MEDIA[roomType === "twin" ? "twin-room" : "single-room"];
}

/** Gallery for a room type. Images illustrate the type, not one numbered apartment. */
export function getRoomGallery(roomType: RoomType): PropertyMedia[] {
  const ids = roomType === "twin" ? TWIN_GALLERY : SINGLE_GALLERY;
  return ids.map((id) => PROPERTY_MEDIA[id]);
}

export function roomTypePreviewCaption(locale: Locale): string {
  return locale === "it"
    ? "Anteprima della tipologia di camera, non di un appartamento numerato."
    : "Preview of the room type, not of a specific numbered apartment.";
}
