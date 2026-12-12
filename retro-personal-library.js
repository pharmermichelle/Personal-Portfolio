/* Device-local game library preferences; no account, XP, or network writes. */
(function(root){
 "use strict";
 const key="retro-hub-personal-library-v1",limit=12;
 function createLibrary(ids,storage){
  const allowed=new Set(ids);
  const clean=(list,max)=>Array.isArray(list)?[...new Set(list.filter(id=>typeof id==="string"&&allowed.has(id)))].slice(0,max):[];
  const normalize=value=>({favorites:clean(value?.favorites,allowed.size),recent:clean(value?.recent,limit)});
  let data={favorites:[],recent:[]},persistent=true;
  function read(){
   try{const raw=(storage??root.localStorage).getItem(key);data=normalize(raw?JSON.parse(raw):null);persistent=true;}
   catch{persistent=false;}
   return snapshot();
  }
  function snapshot(){return {favorites:[...data.favorites],recent:[...data.recent],persistent};}
  function save(){
   try{(storage??root.localStorage).setItem(key,JSON.stringify(data));persistent=true;}
   catch{persistent=false;}
   return snapshot();
  }
  function toggle(id){
   if(!allowed.has(id))return snapshot();
   data.favorites=data.favorites.includes(id)?data.favorites.filter(x=>x!==id):[...data.favorites,id];
   return save();
  }
  function opened(id){if(!allowed.has(id))return snapshot();data.recent=[id,...data.recent.filter(x=>x!==id)].slice(0,limit);return save();}
  function clearRecent(){data.recent=[];return save();}
  read();
  return {snapshot,read,toggle,opened,clearRecent};
 }
 const api={createLibrary,key};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.RetroPersonalLibrary=api;
})(typeof window!=="undefined"?window:globalThis);
