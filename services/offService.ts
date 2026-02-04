
import { OFFProduct } from '../types';

/**
 * Récupère les informations produit via OpenFoodFacts.
 */
export const getProductByBarcode = async (barcode: string): Promise<OFFProduct | null> => {
  try {
    const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
    
    if (!response.ok) {
      throw new Error("Erreur réseau OpenFoodFacts");
    }

    const data = await response.json();

    if (data.status === 1) {
      return {
        code: data.code,
        product_name: data.product.product_name || "Produit inconnu",
        brands: data.product.brands || "Marque inconnue",
        image_url: data.product.image_front_small_url || "",
        categories: data.product.categories || ""
      };
    } else {
      return null;
    }
  } catch (error) {
    console.error("Erreur OFF:", error);
    return null;
  }
};

/**
 * Recherche un produit par son nom pour récupérer une image d'illustration.
 * Stratégie de repli : si la requête complète échoue, on simplifie par mots-clés.
 */
export const searchProductImageByName = async (query: string): Promise<string | undefined> => {
  try {
    const fetchImg = async (q: string) => {
        const cleanQuery = encodeURIComponent(q.trim());
        const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${cleanQuery}&search_simple=1&action=process&json=1&page_size=3`;
        const resp = await fetch(url);
        const d = await resp.json();
        return d.products?.find((p: any) => p.image_front_small_url)?.image_front_small_url;
    };

    let result = await fetchImg(query);
    
    // Si pas de résultat, on essaie les 2 premiers mots
    if (!result && query.split(' ').length > 1) {
        const simplified = query.split(' ').slice(0, 2).join(' ');
        result = await fetchImg(simplified);
    }

    // Si toujours rien, on essaie juste le premier mot (la marque)
    if (!result && query.split(' ').length > 0) {
        result = await fetchImg(query.split(' ')[0]);
    }

    return result;
  } catch (error) {
    console.error("Erreur recherche image alternative:", error);
    return undefined;
  }
};
