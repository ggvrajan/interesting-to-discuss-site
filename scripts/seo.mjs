/* Static metadata only; no JSON-LD scripts or invented publication dates. */
export function articleDateMetadata(r){
 return (r.published_on?'<meta property="article:published_time" content="'+r.published_on+'">':'')+(r.updated_on?'<meta property="article:modified_time" content="'+r.updated_on+'">':'');
}
export function makeSitemap(site,pages,published,esc){
 const rows=[...pages.map(p=>({path:p})),...published.map(r=>({path:r.slug+".html",date:r.updated_on||r.published_on}))];
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+rows.map(r=>'  <url><loc>'+esc(site.base_url+r.path)+'</loc>'+(r.date?'<lastmod>'+r.date+'</lastmod>':'')+'</url>').join("\n")+'\n</urlset>\n';
}
