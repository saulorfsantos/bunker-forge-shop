import { useState, type MouseEvent } from "react";
import { Link2, MessageCircle, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { productShareText, productShareUrl, whatsappShareUrl } from "@/lib/product-share";
import { cn } from "@/lib/utils";

interface ProductShareButtonProps {
  productId: string;
  productName: string;
  className?: string;
}

/**
 * Botão de compartilhar da página do produto. Onde o aparelho oferece a tela nativa de
 * compartilhar (celulares e alguns computadores), ela abre direto com WhatsApp e os outros apps.
 * Nos demais navegadores abre um menu com WhatsApp e copiar link.
 */
export function ProductShareButton({ productId, productName, className }: ProductShareButtonProps) {
  const [open, setOpen] = useState(false);
  const url = productShareUrl(productId);
  const text = productShareText(productName);

  const handleTriggerClick = async (event: MouseEvent<HTMLButtonElement>) => {
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") return;

    // A tela nativa substitui o menu; preventDefault impede o Popover de abrir junto.
    event.preventDefault();
    try {
      await navigator.share({ title: productName, text, url });
    } catch (error) {
      // A pessoa fechou a tela de compartilhar: nada a fazer.
      if (error instanceof DOMException && error.name === "AbortError") return;
      // O navegador recusou (por exemplo, sem permissão): oferece o menu.
      setOpen(true);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado");
      setOpen(false);
    } catch {
      toast.error("Não foi possível copiar o link.", { description: url });
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(event) => void handleTriggerClick(event)}
          aria-label="Compartilhar produto"
          title="Compartilhar"
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-full bg-bunker-black/70 border border-bunker-graphite text-bunker-text-primary hover:bg-bunker-black hover:border-bunker-tan hover:text-bunker-tan transition-colors",
            className,
          )}
        >
          <Share2 className="h-5 w-5" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-56 rounded-sm border-bunker-graphite bg-bunker-charcoal p-2 text-bunker-text-primary"
      >
        <p className="px-2 pb-2 pt-1 text-xs uppercase tracking-wider text-bunker-text-secondary">
          Compartilhar
        </p>
        <a
          href={whatsappShareUrl(text, url)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setOpen(false)}
          className="flex items-center gap-3 rounded-sm px-2 py-2 text-sm hover:bg-bunker-graphite-light hover:text-bunker-tan transition-colors"
        >
          <MessageCircle className="h-4 w-4" />
          WhatsApp
        </a>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="flex w-full items-center gap-3 rounded-sm px-2 py-2 text-left text-sm hover:bg-bunker-graphite-light hover:text-bunker-tan transition-colors"
        >
          <Link2 className="h-4 w-4" />
          Copiar link
        </button>
      </PopoverContent>
    </Popover>
  );
}
