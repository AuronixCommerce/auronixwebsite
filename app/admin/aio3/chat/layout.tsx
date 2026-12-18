import type {ReactNode} from 'react';
import {buildNoIndexSeo} from '@/lib/seo';
export const metadata=buildNoIndexSeo('AIO 3 Private Chat','Private AIO 3 chat with Snuzeiiii web search.','/admin/aio3/chat');
export default function Layout({children}:{children:ReactNode}){return children;}
