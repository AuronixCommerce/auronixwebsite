/** Content growth must not be mistaken for the reader deliberately scrolling away. */
export function followChatScroll(top:number,previousTop:number,height:number,viewport:number,following:boolean) {
  const position=Math.max(0,top),previous=Math.max(0,previousTop);
  if(height-position-viewport<=48)return true;
  if(position<previous-2)return false;
  return following;
}
