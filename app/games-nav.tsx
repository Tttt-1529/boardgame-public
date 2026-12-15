'use client';
import {useEffect} from 'react';
import {installSiteMenu} from '../public/site-menu-v28.mjs';
export default function GamesNav(){
 useEffect(()=>installSiteMenu(),[]);
 return null;
}
