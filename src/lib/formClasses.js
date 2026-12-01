// Classes de formulário compartilhadas pelos painéis laterais.
// Densidade Vercel/Render: h-9, raio 8px e foco com ring suave.

export const inputCls =
  "h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-3 py-1.5 text-sm transition-[color,border-color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/20";

export const textareaCls =
  "flex min-h-16 w-full min-w-0 rounded-lg border border-input bg-transparent px-3 py-2 text-sm transition-[color,border-color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/20 resize-y";

export const labelCls =
  "flex items-center gap-2 text-sm leading-5 font-medium text-foreground";
