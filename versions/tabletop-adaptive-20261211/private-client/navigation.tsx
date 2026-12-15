export const usePathname=()=>location.pathname;
export const useSearchParams=()=>new URLSearchParams(location.search);
export const redirect=(url:string)=>{location.replace(url);return null;};
