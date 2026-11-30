// Orterna Mapsa finns på. Startsidan heter "Mapsa <ort>" och visar ortens
// kartbild; nya orter (Ronneby, senare t.ex. Östermalm eller Nacka) läggs
// till här med en egen kartbild i public/orter/ – inget annat behöver ändras.
//
// Kartbilderna tas fram ur sidans egen kartstil med en fast kamera (center,
// zoom, storlek nedan), så att prislapparna kan placeras exakt på bilden.

export type PlaceImage = { src: string; width: number; height: number; zoom: number };

export type Place = {
  slug: string;
  name: string;
  region: string;
  /** false = visas som "snart" i väljaren. */
  active: boolean;
  center?: { lng: number; lat: number };
  images?: { desktop: PlaceImage; mobile: PlaceImage };
};

export const PLACES: Place[] = [
  {
    slug: "karlskrona",
    name: "Karlskrona",
    region: "Blekinge",
    active: true,
    center: { lng: 15.5895, lat: 56.1735 },
    images: {
      desktop: { src: "/orter/karlskrona-desktop.webp", width: 1600, height: 1000, zoom: 12.6 },
      mobile: { src: "/orter/karlskrona-mobil.webp", width: 800, height: 1000, zoom: 12 },
    },
  },
  { slug: "ronneby", name: "Ronneby", region: "Blekinge", active: false },
  { slug: "karlshamn", name: "Karlshamn", region: "Blekinge", active: false },
  { slug: "solvesborg", name: "Sölvesborg", region: "Blekinge", active: false },
];

export const DEFAULT_PLACE = PLACES[0];

/**
 * Var en plats hamnar på ortens kartbild, som andel av bredd och höjd (0–1).
 * Web Mercator med 512 px-rutor, som MapLibre.
 */
export function projectOnImage(place: Place, img: PlaceImage, lng: number, lat: number): { x: number; y: number } {
  const c = place.center!;
  const world = 512 * 2 ** img.zoom;
  const mx = (l: number) => ((l + 180) / 360) * world;
  const my = (a: number) => {
    const s = Math.sin((a * Math.PI) / 180);
    return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world;
  };
  return {
    x: 0.5 + (mx(lng) - mx(c.lng)) / img.width,
    y: 0.5 + (my(lat) - my(c.lat)) / img.height,
  };
}
