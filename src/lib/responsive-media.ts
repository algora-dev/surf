import {responsiveMedia} from './responsive-media-data';

/** Preserve embedded preview assets, while production uses browser-selected sizes. */
export function responsiveImage(src:string, asset:(path:string)=>string, sizes:string) {
  const source = asset(src);
  const entry = responsiveMedia[src as keyof typeof responsiveMedia];
  if (!entry) return {src:source};
  if (source !== src) return {src:source, width:entry.width, height:entry.height};
  return {
    src:source,
    srcSet:entry.variants.map(item=>`${asset(item.src)} ${item.width}w`).join(', '),
    sizes,
    width:entry.width,
    height:entry.height,
  };
}

export const gallerySizes = '(max-width: 760px) calc(100vw - 40px), (max-width: 1200px) 48vw, 600px';
export const cardSizes = '(max-width: 620px) calc(100vw - 40px), (max-width: 900px) 46vw, 300px';
export const halfPageSizes = '(max-width: 760px) calc(100vw - 40px), (max-width: 1200px) 48vw, 600px';
