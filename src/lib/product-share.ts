// Links e prévia usados quando alguém compartilha um produto (WhatsApp, redes, copiar link).
// Sem dependências do app, para poder ser testado direto no Node.

export const SITE_URL = "https://bunker81.com.br";
export const SITE_NAME = "Bunker 81 Airsoft";

const DESCRIPTION_LIMIT = 180;

/** Endereço público da página do produto, sempre no domínio da loja. */
export function productShareUrl(productId: string, site: string = SITE_URL): string {
  return `${site}/product/${encodeURIComponent(productId)}`;
}

export function productShareText(productName: string): string {
  return `Olha este produto na Bunker 81: ${productName.trim()}`;
}

/** Abre o WhatsApp (app ou web) com a mensagem pronta para a pessoa escolher o contato. */
export function whatsappShareUrl(text: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
}

/** As prévias de link exigem imagem com endereço completo. */
export function absoluteImageUrl(
  src: string | undefined,
  site: string = SITE_URL,
): string | undefined {
  const value = src?.trim();
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("//")) return `https:${value}`;
  if (value.startsWith("/")) return `${site}${value}`;
  return undefined;
}

export function previewDescription(description: string | undefined, priceLabel?: string): string {
  const text = (description ?? "").replace(/\s+/g, " ").trim();
  const shortText =
    text.length > DESCRIPTION_LIMIT ? `${text.slice(0, DESCRIPTION_LIMIT - 1).trimEnd()}…` : text;
  const parts = [priceLabel?.trim(), shortText].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(" · ") : `Produto da ${SITE_NAME}.`;
}

export interface ProductPreview {
  id: string;
  name: string;
  description: string;
  image?: string;
  priceLabel?: string;
}

type MetaTag =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string };

/** Metatags lidas pelo WhatsApp, Facebook e outros ao gerar a prévia do link. */
export function productPreviewMeta(preview: ProductPreview, site: string = SITE_URL): MetaTag[] {
  const title = `${preview.name} — ${SITE_NAME}`;
  const description = previewDescription(preview.description, preview.priceLabel);
  const url = productShareUrl(preview.id, site);
  const image = absoluteImageUrl(preview.image, site);

  const meta: MetaTag[] = [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: preview.name },
    { property: "og:description", content: description },
    { property: "og:type", content: "product" },
    { property: "og:url", content: url },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "pt_BR" },
    { name: "twitter:title", content: preview.name },
    { name: "twitter:description", content: description },
  ];

  if (image) {
    meta.push(
      { property: "og:image", content: image },
      { property: "og:image:alt", content: preview.name },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: image },
    );
  }

  return meta;
}
