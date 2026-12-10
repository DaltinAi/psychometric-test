import { BASE_URL } from "@/utils/Constants";

// Navbar and footer links open the main Edvia website (this site is hosted separately).
export const mainSiteUrl = (path: string) => (/^https?:/.test(path) ? path : BASE_URL + path);
