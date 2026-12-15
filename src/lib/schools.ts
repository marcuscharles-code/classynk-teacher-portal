export interface SchoolBrand {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  motto: string;
  location: string;
  initials: string;
  colors: {
    primary: string;
    primaryForeground: string;
    accent: string;
    soft: string;
  };
}

/** Demo school branding. A real deployment would resolve these fields from the school slug. */
export const DEFAULT_SCHOOL: SchoolBrand = {
  id: "school1",
  slug: "lekki-heights",
  name: "Lekki Heights Secondary School",
  shortName: "Lekki Heights",
  motto: "Knowledge. Character. Excellence.",
  location: "Lekki, Lagos",
  initials: "LH",
  colors: {
    primary: "#084236",
    primaryForeground: "#FEFAF1",
    accent: "#FC9F30",
    soft: "#F9E4C7",
  },
};

const SCHOOLS: SchoolBrand[] = [DEFAULT_SCHOOL];

export function getSchoolBySlug(slug: string): SchoolBrand | null {
  const normalized = slug.trim().toLowerCase();
  return SCHOOLS.find((school) => school.slug === normalized) ?? null;
}
