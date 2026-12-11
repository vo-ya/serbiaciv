// All image bounds are WGS84. The atlas uses an affine equirectangular
// projection, so each north-up tile maps to an axis-aligned rectangle.
function pixelAt(tile,lon,lat) {
  const [west,south,east,north]=tile.bounds;
  if(lon<west || lon>=east || lat<=south || lat>north)return null;
  return [Math.floor((lon-west)/(east-west)*tile.width),Math.floor((north-lat)/(north-south)*tile.height)];
}

function loadImage(file) {
  const image=new Image();
  image.src='data/'+file;
  return image.decode().then(()=>image);
}

export async function loadLandCover(project,redraw) {
  const response=await fetch('data/landcover.json');
  if(!response.ok)throw new Error('Could not load land cover');
  const meta=await response.json();
  const classes=new Map(meta.classes.map(item=>[item.code,item]));
  const colors=new Map(meta.classes.map(item=>[parseInt(item.color.slice(1),16),item]));
  function withPosition(tile) {
    const [w,s,e,n]=tile.bounds,[x,y]=project(w,n),[right,bottom]=project(e,s);
    return {...tile,x,y,w:right-x,h:bottom-y};
  }
  const overview=withPosition(meta.overview),tiles=meta.tiles.map(withPosition);
  const [overviewImage,shade]=await Promise.all([loadImage(overview.image),loadImage('terrain-shade.png')]);
  const cache=new Map();
  const scratch=document.createElement('canvas');
  scratch.width=scratch.height=1;
  const pick=scratch.getContext('2d',{willReadFrequently:true});
  function sample(image,x,y) {
    pick.clearRect(0,0,1,1);
    pick.drawImage(image,x,y,1,1,0,0,1,1);
    const [r,g,b,a]=pick.getImageData(0,0,1,1).data;
    return a===255 ? colors.get(r*65536+g*256+b) : undefined;
  }
  function getTile(tile) {
    const existing=cache.get(tile);
    if(existing){cache.delete(tile);cache.set(tile,existing);return existing;}
    const entry={bitmap:null,trees:[]};
    cache.set(tile,entry);
    entry.ready=loadImage(tile.image).then(img=>{
      entry.bitmap=img;
      // Sample on a stable lattice. A tree symbol needs tree cover at its
      // base and on either side, so narrow built-up valleys stay visible.
      const surface=document.createElement('canvas');
      surface.width=img.width;surface.height=img.height;
      const context=surface.getContext('2d');
      context.drawImage(img,0,0);
      const raw=context.getImageData(0,0,img.width,img.height).data;
      const tree=parseInt(classes.get(10).color.slice(1),16);
      function forest(x,y){
        const k=(y*img.width+x)*4;
        return raw[k+3]===255 && raw[k]*65536+raw[k+1]*256+raw[k+2]===tree;
      }
      for(let y=18;y<img.height-18;y+=36)for(let x=18;x<img.width-18;x+=36) {
        const seed=(x*131+y*17)%41;
        const col=x+seed%13-6,row=y+(seed*7)%13-6;
        if(forest(col,row)&&forest(col-5,row)&&forest(col+5,row)&&forest(col,row-6)){
          entry.trees.push([tile.x+(col+.5)*tile.w/tile.width,tile.y+(row+.5)*tile.h/tile.height,seed]);
        }
      }
      surface.width=surface.height=0;
      redraw();
      return img;
    }).catch(()=>{
      // Keep the georeferenced overview visible if a detail tile cannot load.
      return null;
    });
    if(cache.size>16)cache.delete(cache.keys().next().value);
    return entry;
  }
  function paint(ctx,view,terrain,drawTree) {
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(overviewImage,overview.x,overview.y,overview.w,overview.h);
    const visible=[];
    if(view.scale>=4){
      ctx.imageSmoothingEnabled=false;
      for(const t of tiles){
        if(t.x>view.right||t.x+t.w<view.left||t.y>view.bottom||t.y+t.h<view.top)continue;
        const entry=getTile(t);
        if(entry.bitmap){ctx.drawImage(entry.bitmap,t.x,t.y,t.w,t.h);visible.push(entry);}
      }
    }
    if(terrain){
      ctx.imageSmoothingEnabled=true;
      ctx.drawImage(shade,overview.x,overview.y,overview.w,overview.h);
      if(view.scale>=7)for(const entry of visible)for(const [x,y,v] of entry.trees){
        if(x>=view.left-2&&x<=view.right+2&&y>=view.top-2&&y<=view.bottom+2)drawTree(ctx,x,y,view.scale,v);
      }
    }
    ctx.restore();
  }
  async function classAt(lon,lat) {
    const tile=tiles.find(t=>pixelAt(t,lon,lat));
    if(!tile)return null;
    const image=await getTile(tile).ready;
    if(!image)return null;
    return sample(image,...pixelAt(tile,lon,lat)) ?? null;
  }
  return {meta,classes,paint,classAt};
}
