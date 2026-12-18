import type {ReactNode} from 'react';
import {buildNoIndexSeo} from '@/lib/seo';
export const metadata=buildNoIndexSeo('AIO 3 Test Lab','Private prelaunch model evaluation workspace.','/admin/aio3');
export default function Layout({children}:{children:ReactNode}){return children;}
