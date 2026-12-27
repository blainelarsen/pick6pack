import {marked} from 'marked';
import sanitize from 'sanitize-html';
export const prettyDate = iso => new Date(iso+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
export function render(text) {
  return sanitize(marked.parse(text), {
    allowedTags:['p','h2','h3','h4','strong','b','em','i','blockquote','ul','ol','li','a','hr','br','del','code','pre'],
    allowedAttributes:{a:['href'],ol:['start']},allowedSchemes:['https','http','mailto'],allowProtocolRelative:false
  });
}
export const minutes = body => Math.max(1,Math.ceil(render(body).replace(/<[^>]+>/g,' ').trim().split(/\s+/).length/225));
