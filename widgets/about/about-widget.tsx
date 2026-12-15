'use client'

import { Button } from '@sharpening/shadcn/components/button'
import { Typography } from '@sharpening/shadcn/components/typography'
import Link from 'next/link'
import type { FC } from 'react'
import { APP_NAME } from '@/shared/constant/app'
import { ABOUT_DETAILS } from '@/shared/constant/marketing'
import { ko } from '@/shared/lib/i18n'

export const AboutWidget: FC = () => {
    return (
        <div className='flex min-h-dvh flex-col bg-background'>
            <header
                data-sticky-chrome='header'
                className='sticky top-0 z-30 flex h-header-mobile items-stretch border-b border-border bg-sidebar md:h-header'>
                <Link
                    href='/'
                    className='flex items-center ps-3 pe-3 text-sm font-semibold tracking-tight outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring md:ps-4'>
                    {APP_NAME}
                </Link>
                <nav className='ms-auto flex items-stretch'>
                    <Button variant='ghost' size='bar-sm' asChild className='border-s border-border'>
                        <Link href='/about' aria-current='page'>
                            {ko.about}
                        </Link>
                    </Button>
                    <Button variant='ghost' size='bar-sm' asChild className='border-s border-border text-muted-foreground hover:text-foreground'>
                        <Link href='/login'>{ko.getStarted}</Link>
                    </Button>
                </nav>
            </header>

            <main className='flex-1'>
                <section className='flex min-h-[60dvh] flex-col items-center justify-center gap-4 border-b border-border px-6 text-center'>
                    <Typography variant='display' className='max-w-2xl'>
                        오픈 스탠다드 위에
                        <br />
                        세워진 캘린더
                    </Typography>
                    <p className='max-w-lg text-sm text-muted-foreground'>
                        bcalendar는 CalDAV와 ICS 표준을 기반으로 동작합니다. 특정 서비스에 종속되지 않고, 어떤 캘린더 앱과도 호환됩니다.
                    </p>
                </section>

                <section className='grid gap-px border-b border-border bg-border md:grid-cols-2'>
                    {ABOUT_DETAILS.map((item) => (
                        <div key={item.title} className='flex flex-col gap-2 bg-card p-6'>
                            <h2 className='text-sm font-semibold'>{item.title}</h2>
                            <p className='max-w-2xl text-xs leading-relaxed text-muted-foreground'>{item.desc}</p>
                        </div>
                    ))}
                </section>

                <section className='flex flex-col items-center gap-3 border-b border-border px-6 py-16 text-center'>
                    <h2 className='text-lg font-semibold tracking-tight'>{ko.tryNow}</h2>
                    <p className='text-sm text-muted-foreground'>{ko.freeToUse}</p>
                    <Button asChild size='lg' className='mt-2'>
                        <Link href='/login'>{ko.startFree}</Link>
                    </Button>
                </section>
            </main>

            <footer className='flex h-sub-bar items-center justify-center text-2xs text-muted-foreground'>
                <p>&copy; 2026 {APP_NAME}</p>
            </footer>
        </div>
    )
}
