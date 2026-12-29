# Bunker 81 Airsoft

E-commerce completo da Bunker 81 Airsoft — "Onde a missão começa".

## Stack

- **Vite 7** + **React 19** + **TypeScript** (strict)
- **TanStack Router v1** em modo SPA puro (file-based routing, sem SSR)
- **Tailwind CSS v4** com design system "Tactical Dark"
- **shadcn/ui** + **lucide-react** + **sonner** para toasts
- **Zod** + `@tanstack/zod-adapter` para validação de search params

## Estrutura de pastas

```
src/
├── assets/              # Imagens da marca (logo-shield, mascote, background)
├── components/          # Componentes reutilizáveis
│   ├── ui/              # shadcn/ui
│   ├── Header.tsx
│   ├── Footer.tsx
│   ├── Layout.tsx
│   ├── ProductCard.tsx
│   ├── ProductCarousel.tsx
│   ├── CategoryCard.tsx
│   ├── BunkerBadge.tsx
│   ├── PriceTag.tsx
│   └── SectionTitle.tsx
├── contexts/            # Estado global leve (Context API + localStorage)
│   ├── CartContext.tsx
│   └── FavoritesContext.tsx
├── data/
│   └── mockData.ts      # Catálogo, categorias, marcas e helpers
├── routes/              # File-based routing (TanStack Router)
│   ├── __root.tsx       # Shell + Providers + 404 global
│   ├── index.tsx        # /
│   ├── category.$slug.tsx   # /category/:slug
│   ├── product.$id.tsx      # /product/:id
│   ├── search.tsx           # /search?q=...
│   └── cart.tsx             # /cart
├── types/
│   └── product.ts
└── styles.css           # Tokens da paleta Tactical Dark
```

## Design System

Paleta semântica em `src/styles.css` (oklch). Use tokens via classes Tailwind:

| Token             | Uso                                |
| ----------------- | ---------------------------------- |
| `bunker-black`    | Fundo principal                    |
| `bunker-charcoal` | Cards, headers de seção            |
| `bunker-graphite` | Bordas, divisores, hover           |
| `bunker-tan`      | CTA primário, preços, links ativos |
| `bunker-tan-dark` | Hover do Tan                       |
| `bunker-military` | Badges promocionais, selos         |
| `bunker-danger`   | Badges de desconto alto, alertas   |
| `bunker-text-*`   | Tipografia primária / secundária   |

Fontes: **Oswald** (display/títulos) + **Inter** (corpo) via Google Fonts.

## Trocando o mockData pelo Supabase no futuro

Toda a camada de dados está centralizada em `src/data/mockData.ts` e exposta por funções puras:

```ts
getProductById(id);
getProductsByCategory(slug);
searchProducts(query);
getFeaturedProducts();
getPromoProducts();
getGearProducts();
getCategoryBySlug(slug);
```

Para migrar para Supabase:

1. Mantenha as **interfaces** em `src/types/product.ts` como contrato.
2. Crie um cliente Supabase (`src/lib/supabase.ts`).
3. Reescreva cada função de `mockData.ts` para retornar `Promise<Product[]>` consultando a tabela `products`.
4. Em cada rota/componente que consome essas funções, troque a chamada síncrona por `useEffect`/`useQuery` (TanStack Query é a escolha natural já que TanStack Router está no projeto).
5. Os contexts `CartContext` e `FavoritesContext` continuam locais (localStorage) — basta sincronizar com a tabela do usuário autenticado.

Nada além de `src/data/mockData.ts` precisa ser tocado para a troca.

## Scripts

```bash
npm run dev      # dev server
npm run build    # build de produção
npm run preview  # preview do build
```

## Imagens locais de produto

Quando um produto do Medusa não tiver `images` nem `thumbnail`, o storefront procura imagens locais
primeiro pelo `handle` e depois pelo `product.id`. Para adicionar fotos, use o identificador escolhido
como nome da pasta:

```bash
mkdir -p src/assets/products/<handle-ou-prod-id>
# copiar para a pasta, em ordem alfabética zero-padded:
# 01.webp  02.webp  03.webp
npm run build
```

Também são aceitos `.jpg`, `.jpeg` e `.png`. `01` é o thumbnail e os demais arquivos formam a
galeria. Não é necessário editar código; o manifest é gerado pelo Vite durante o build.

## Configuração do checkout

O storefront usa somente configurações públicas de browser:

```bash
VITE_MEDUSA_BACKEND_URL=
VITE_MEDUSA_PUBLISHABLE_KEY=
VITE_MERCADO_PAGO_PUBLIC_KEY=
```

Copie `.env.example` para `.env.local`, que é carregado automaticamente pelo Vite em dev/build e é
explicitamente ignorado pelo Git, e preencha apenas os valores públicos do ambiente local. A public
key `VITE_MERCADO_PAGO_PUBLIC_KEY` é aceita somente pelo ambiente.
Ela é injetada no bundle em build/dev time pelo Vite.
Para desenvolvimento, use exclusivamente `.env.local`.
Para manter a configuração local isolada, nunca use `.env` como destino de configuração.
Em produção, o operador deve definir a variável no
ambiente de build, sem versionar o valor no repositório. A ausência da public key bloqueia somente o
formulário de cartão de forma segura; Pix continua disponível quando o provider Pix estiver
habilitado no backend.
Access token e webhook secret do Mercado Pago pertencem exclusivamente ao backend e **nunca** devem
ser configurados ou expostos no storefront.

O checkout usa as rotas Store API nativas para obter/criar a payment collection, iniciar uma payment
session, consultar o carrinho e completar o carrinho após confirmação autoritativa do pagamento. Não
há endpoint custom no browser.

## Área do cliente

A área em `/account` usa Customers/Auth nativos do Medusa. O token JWT do cliente fica somente em
`sessionStorage`, é removido no logout e nunca é substituído por credencial administrativa. Um
carrinho criado como convidado é transferido explicitamente após login; no logout, o navegador passa
a usar um novo carrinho convidado.

Pedidos são consultados exclusivamente pela rota autenticada de listagem, inclusive no detalhe. O
backend deve aplicar a middleware de proprietário da PR complementar antes do go-live; ela bloqueia
`GET /store/orders/:id` para visitantes e para outro cliente. A confirmação imediata do checkout
convidado usa somente o recibo retornado pela conclusão do carrinho e guardado na sessão do browser.

A recuperação de senha usa o token temporário e de uso único do Medusa. O envio real depende da
configuração SendGrid e da URL pública do storefront descritas na PR complementar do backend.

No deploy Cloudflare, as duas variáveis públicas `VITE_MEDUSA_BACKEND_URL` e
`VITE_MEDUSA_PUBLISHABLE_KEY` precisam existir como bindings do Worker. O bundle do navegador usa a
injeção do Vite e o SSR lê os mesmos bindings públicos por `process.env`; nenhuma credencial
administrativa deve ser configurada no storefront.

A loja em produção é publicada pelo build automático da Cloudflare (Workers Builds) na conta do Adriano, a cada merge na `main`.
