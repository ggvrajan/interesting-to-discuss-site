/* Deliberate, narrow semantic improvements to generated pages; no scripts or CSP changes. */
export function accessiblePage(html){
 // Move the existing skip link into the banner landmark without changing its target.
 html=html.replace(/(<a class="skip" href="#main">Skip to content<\/a>)(\s*)(<header\b[^>]*>)/g,(_,skip,space,header)=>header+space+skip);
 // Reference lists belong to their article, not to a separate complementary landmark.
 html=html.replace(/<aside class="references">([\s\S]*?)<\/aside>/g,'<div class="references">$1</div>');
 // Scrollable scientific content needs an accessible name and a keyboard focus target.
 html=html.replace(/<div class="table-wrap"><table><caption>([\s\S]*?)<\/caption>/g,(_,caption)=>'<div class="table-wrap" role="region" tabindex="0" aria-label="'+caption.replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;")+'"><table><caption>'+caption+'</caption>');
 html=html.replace(/<div class="math-display" style="/g,'<div class="math-display" role="region" tabindex="0" aria-label="Displayed equation" style="');
 return html;
}
