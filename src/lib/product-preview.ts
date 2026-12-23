import placeholderImage from "@/assets/logo-shield.png";
import {
  BRAZIL_REGION_ID,
  MEDUSA_BACKEND_URL,
  MEDUSA_PUBLISHABLE_KEY,
  PRODUCT_LIST_FIELDS,
} from "@/lib/medusa";
import { mapMedusaProduct, type MedusaProduct } from "@/lib/catalog";
import { formatBRL } from "@/lib/money";
import { resolveLocalProductImages } from "@/lib/product-images";
import type { ProductPreview } from "@/lib/product-share";

/**
 * Dados da prévia do link (nome, foto, preço) lidos no servidor, para que o WhatsApp e as redes
 * sociais, que não executam JavaScript, vejam o produto. Usa a API pública direto, como o
 * sitemap, porque o sdk guarda o login no sessionStorage e quebra no servidor.
 * Qualquer falha devolve null: a página abre normalmente com a prévia genérica da loja.
 */
export async function fetchProductPreview(productId: string): Promise<ProductPreview | null> {
  if (!productId) return null;

  try {
    const query = new URLSearchParams({ region_id: BRAZIL_REGION_ID, fields: PRODUCT_LIST_FIELDS });
    const response = await fetch(
      `${MEDUSA_BACKEND_URL}/store/products/${encodeURIComponent(productId)}?${query}`,
      { headers: { "x-publishable-api-key": MEDUSA_PUBLISHABLE_KEY } },
    );
    if (!response.ok) return null;

    const { product } = (await response.json()) as { product?: MedusaProduct };
    if (!product?.id || !product.title) return null;

    const mapped = mapMedusaProduct(product, placeholderImage, resolveLocalProductImages);
    const priceLabel = mapped.priceAvailable
      ? `${mapped.requiresVariantSelection ? "A partir de " : ""}${formatBRL(mapped.currentPrice)}`
      : undefined;

    return {
      id: mapped.id,
      name: mapped.name,
      description: mapped.description,
      image: mapped.images[0],
      priceLabel,
    };
  } catch {
    return null;
  }
}
