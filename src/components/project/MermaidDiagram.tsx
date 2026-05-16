import { useEffect, useRef } from "react";
import mermaid from "mermaid";

mermaid.initialize({
  startOnLoad: false,
  theme: "dark",
  themeVariables: {
    primaryColor: "#4f46e5",
    primaryTextColor: "#fafafa",
    primaryBorderColor: "#6366f1",
    lineColor: "#818cf8",
    secondaryColor: "#1e1e5a",
    tertiaryColor: "#141432",
    background: "#0a0a1a",
  },
  fontFamily: "DM Sans, system-ui, sans-serif",
});

export function MermaidDiagram({ chart, id }: { chart: string; id: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const render = async () => {
      try {
        const { svg } = await mermaid.render(`m-${id}-${Date.now()}`, chart);
        if (ref.current) ref.current.innerHTML = svg;
      } catch (e: any) {
        if (ref.current) {
          ref.current.innerHTML = `<div class="text-destructive text-sm p-4">Diagram render error: ${e.message}</div>`;
        }
      }
    };
    render();
  }, [chart, id]);

  return <div ref={ref} className="overflow-x-auto p-4 bg-muted/20 rounded-lg border border-border" />;
}
