import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  absoluteImageUrl,
  previewDescription,
  productPreviewMeta,
  productShareText,
  productShareUrl,
  whatsappShareUrl,
} from "../src/lib/product-share.ts";

const readSource = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("share links always point to the store's product page", () => {
  assert.equal(productShareUrl("prod_01ABC"), "https://bunker81.com.br/product/prod_01ABC");
  assert.equal(productShareUrl("a b/c"), "https://bunker81.com.br/product/a%20b%2Fc");
});

test("WhatsApp link carries the message and the product link, encoded", () => {
  const text = productShareText("  Rossi Neptune 416 (ET) Elét. 6mm ");
  assert.equal(text, "Olha este produto na Bunker 81: Rossi Neptune 416 (ET) Elét. 6mm");
  const link = whatsappShareUrl(text, "https://bunker81.com.br/product/prod_1");
  assert.ok(link.startsWith("https://wa.me/?text="));
  assert.equal(
    decodeURIComponent(link.slice("https://wa.me/?text=".length)),
    `${text}\nhttps://bunker81.com.br/product/prod_1`,
  );
});

test("preview images become absolute URLs or are left out", () => {
  assert.equal(absoluteImageUrl("https://cdn.example/x.jpg"), "https://cdn.example/x.jpg");
  assert.equal(absoluteImageUrl("//cdn.example/x.jpg"), "https://cdn.example/x.jpg");
  assert.equal(absoluteImageUrl("/assets/x.jpg"), "https://bunker81.com.br/assets/x.jpg");
  assert.equal(absoluteImageUrl("data:image/png;base64,AAA"), undefined);
  assert.equal(absoluteImageUrl("   "), undefined);
  assert.equal(absoluteImageUrl(undefined), undefined);
});

test("preview description shows the price first and stays short", () => {
  assert.equal(
    previewDescription("  Rifle   elétrico\n6mm ", "R$ 3.350,00"),
    "R$ 3.350,00 · Rifle elétrico 6mm",
  );
  assert.equal(previewDescription("", undefined), "Produto da Bunker 81 Airsoft.");
  const long = previewDescription("a".repeat(400));
  assert.equal(long.length, 180);
  assert.ok(long.endsWith("…"));
});

test("product preview meta names the product, its photo and its page", () => {
  const meta = productPreviewMeta({
    id: "prod_1",
    name: "Rossi Neptune 416",
    description: "Rifle elétrico",
    image: "https://cdn.example/rossi.jpg",
    priceLabel: "R$ 3.350,00",
  });
  const byKey = Object.fromEntries(
    meta.map((tag) =>
      "title" in tag ? ["title", tag.title] : [tag.property ?? tag.name, tag.content],
    ),
  );
  assert.equal(byKey.title, "Rossi Neptune 416 — Bunker 81 Airsoft");
  assert.equal(byKey["og:title"], "Rossi Neptune 416");
  assert.equal(byKey["og:description"], "R$ 3.350,00 · Rifle elétrico");
  assert.equal(byKey["og:url"], "https://bunker81.com.br/product/prod_1");
  assert.equal(byKey["og:image"], "https://cdn.example/rossi.jpg");
  assert.equal(byKey["twitter:card"], "summary_large_image");

  const noImage = productPreviewMeta({ id: "prod_2", name: "Sem foto", description: "" });
  assert.ok(!noImage.some((tag) => "property" in tag && tag.property === "og:image"));
});

test("product page shows the share button on the photo and reads the preview on the server", () => {
  const route = readSource("../src/routes/product.$id.tsx");
  assert.match(route, /<ProductShareButton\s+productId=\{product\.id\}/);
  assert.match(
    route,
    /typeof window === "undefined" \? await fetchProductPreview\(params\.id\) : null/,
  );
  assert.match(route, /productPreviewMeta\(loaderData\.preview\)/);

  const button = readSource("../src/components/ProductShareButton.tsx");
  assert.match(button, /navigator\.share\(/);
  assert.match(button, /whatsappShareUrl\(text, url\)/);
  assert.match(button, /navigator\.clipboard\.writeText\(url\)/);
  assert.match(button, /rel="noopener noreferrer"/);

  const preview = readSource("../src/lib/product-preview.ts");
  assert.match(preview, /catch \{\s*return null;/);
});
