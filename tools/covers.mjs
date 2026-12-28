import fs from 'node:fs';
import sharp from 'sharp';

export const reserved = ['/houston.jpg','/nfl-32282496.jpg'];
export const library = {
 '/nfl-26840761.jpg':'Lumen Field, Seattle',
 '/nfl-33133737.jpg':'Mercedes-Benz Stadium, Atlanta',
 '/nfl-36624679.jpg':'NFL football in hand',
 '/nfl-29401905.jpg':'MetLife Stadium',
 '/nfl-128457.jpg':'San Francisco game',
 '/nfl-7154760.jpg':'NFL football',
 '/nfl-38184658.jpg':'Fans in the stands',
 '/nfl-22602112.jpg':'Soldier Field',
 '/nfl-15170802.jpg':'Bills fan'
};

// Compare small RGB previews so renaming, resizing or JPEG re-encoding
// a photo doesn't defeat the check.
async function preview(input){
 return sharp(input).rotate().resize(32,32,{fit:'fill'}).removeAlpha().toColourspace('srgb').raw().toBuffer();
}
function same(a,b){
 let sum=0;
 for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i]);
 return sum/a.length<5;
}
export async function checkCovers(candidate){
 const seen=[];
 const add=async (cover,title,data)=>{
   const pixels=await preview(data || 'public'+cover);
   const match=seen.find(item=>item.cover===cover || same(item.pixels,pixels));
   if(match)throw Error('This photo is already used by '+match.title+'. Choose a different cover.');
   seen.push({cover,title,pixels});
 };
 for(const cover of reserved)await add(cover,'the homepage');
 for(const f of fs.readdirSync('src/posts')){
   if(!f.endsWith('.json')||f===candidate?.slug+'.json')continue;
   const post=JSON.parse(fs.readFileSync('src/posts/'+f,'utf8'));
   await add(post.cover,post.title);
 }
 if(candidate)await add(candidate.cover,candidate.title,candidate.photo);
}
