export const DEFAULT_SCHOOL_SLUG = "greenfield-school-a0d726";

export interface SchoolBrand {
  schoolId: string;
  schoolName: string;
  logo: string;
  slug: string;
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
  };
  motto: string;
}

export interface Color {
  primary: string;
  primaryForeground: string;
  accent: string;
  soft: string;
}

export const DEFAULT_COLOR: Color = {
  primary: "#084236",
  primaryForeground: "#FEFAF1",
  accent: "#FC9F30",
  soft: "#F9E4C7",
};
