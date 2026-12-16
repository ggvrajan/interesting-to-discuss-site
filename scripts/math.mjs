import katex from "katex";

// Static MathML only: no browser JavaScript, CDN or remote font.
export function renderMath(source, display=false) {
  if(typeof source!=="string" || !source.trim() || source.length>8000) throw Error("Invalid equation length");
  if(/\\(?:href|url|includegraphics|html[A-Za-z]*|class|style|cssId|unicode|def|gdef|edef|xdef|let|futurelet|newcommand|renewcommand|providecommand|global|catcode|input|include|write|csname)\b/.test(source)) throw Error("Disallowed equation command");
  const markup=katex.renderToString(source.trim(),{
    displayMode:display,output:"mathml",throwOnError:true,trust:false,
    strict:"error",maxExpand:500,maxSize:20,macros:{}
  });
  if(!/<math(?:\s|>)/.test(markup) || /<(?:script|iframe|object|embed|img|a|svg)\b|\s(?:href|src|on[a-z]+)\s*=/i.test(markup)) throw Error("Unsafe or missing MathML");
  return display?'<div class="math-display" style="overflow-x:auto;margin:1em 0;text-align:center">'+markup+'</div>':markup;
}
