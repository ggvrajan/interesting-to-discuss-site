/* Imported reference lists; historical labels and URLs, not newly verified. */
export function renderMigrationReferences(items){
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 if(!Array.isArray(items)||!items.length||items.length>100)throw Error("Invalid migrated references");
 return '<aside class="references"><h3>Sources &amp; further reading</h3><ul>'+items.map(x=>{if(!x||typeof x.label!=="string"||!x.label.trim()||!(x.url===null||typeof x.url==="string"&&/^https:\/\/[^\s<>"']+$/.test(x.url)))throw Error("Invalid migrated reference");return "<li>"+(x.url?'<a href="'+esc(x.url)+'">'+esc(x.label)+'</a>':esc(x.label))+"</li>"}).join("")+"</ul></aside>";
}
