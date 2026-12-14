// Function to get the full image URL
import { apiBaseUrl } from "./apiBaseService.tsx";

const defaultImage = "/img/placeholder.jpg";

const getImageUrl = (image: string | null | undefined) => {
  return image ? `${image}` : `${apiBaseUrl}${defaultImage}`;
};

export default getImageUrl;
