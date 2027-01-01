import letter from '../assets/previews/shows/letter.webp'
import crossing from '../assets/previews/shows/crossing.webp'
import mirror from '../assets/previews/shows/mirror.webp'
import year from '../assets/previews/shows/new-year.webp'
import starlight from '../assets/previews/shows/starlight.webp'
import aurora from '../assets/previews/shows/aurora.webp'
import mountain from '../assets/previews/shows/mountain-song.webp'
import victoria from '../assets/previews/shows/victoria-harbour.webp'

export const posters={letter,crossing,mirror,'new-year':year,starlight,aurora,'mountain-song':mountain,'victoria-harbour':victoria}

export function bindPoster(thumb,img,key){
  img.src=posters[key]
  img.decoding='async'
  let hold
  function cancel(){
    clearTimeout(hold)
    thumb.classList.remove('playing')
  }
  thumb.onpointerenter=e=>{if(e.pointerType==='mouse')thumb.classList.add('playing')}
  thumb.onpointerdown=e=>{
    if(e.pointerType!=='mouse')hold=setTimeout(()=>thumb.classList.add('playing'),300)
  }
  thumb.oncontextmenu=e=>e.preventDefault()
  thumb.onpointerup=thumb.onpointerleave=thumb.onpointercancel=cancel
}
