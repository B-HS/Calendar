'use client'

import { Button } from '@sharpening/shadcn/components/button'
import { Typography } from '@sharpening/shadcn/components/typography'
import Link from 'next/link'
import type { FC } from 'react'
import { APP_NAME } from '@/shared/constant/app'
import { HOME_FEATURES } from '@/shared/constant/marketing'
import { useSession } from '@/shared/lib/auth-client'
import { ko } from '@/shared/lib/i18n'

export const HomeWidget: FC = () => {
    const { data: session } = useSession()
    const authHref = session ? '/calendar' : '/login'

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
                    <Button variant='ghost' size='bar-sm' asChild className='border-s border-border text-muted-foreground hover:text-foreground'>
                        <Link href='/about'>{ko.about}</Link>
                    </Button>
                    <Button variant='ghost' size='bar-sm' asChild className='border-s border-border'>
                        <Link href={authHref}>{ko.getStarted}</Link>
                    </Button>
                </nav>
            </header>

            <main className='flex-1'>
                <section className='flex min-h-[calc(100dvh-2.5rem)] flex-col items-center justify-center gap-4 border-b border-border px-6 text-center md:min-h-[calc(100dvh-2.75rem)]'>
                    <Typography variant='eyebrow'>CalDAV · ICS · 오픈 스탠다드</Typography>
                    <Typography variant='display' className='max-w-2xl'>
                        당신의 시간을
                        <br />
                        <span className='text-signal'>깔끔하게</span>
                    </Typography>
                    <p className='max-w-md text-sm text-muted-foreground'>
                        드래그로 일정을 옮기고, 늘리고, 관리하세요. CalDAV로 어디서든 동기화됩니다.
                    </p>
                    <div className='mt-2 flex flex-col gap-2 sm:flex-row'>
                        <Button asChild size='lg'>
                            <Link href={authHref}>{ko.startFree}</Link>
                        </Button>
                        <Button asChild variant='outline' size='lg'>
                            <Link href='/about'>{ko.learnMore}</Link>
                        </Button>
                    </div>
                </section>

                <section className='grid gap-px border-b border-border bg-border sm:grid-cols-3'>
                    {HOME_FEATURES.map((feature) => (
                        <div key={feature.title} className='flex flex-col gap-2 bg-card p-6'>
                            <h2 className='text-sm font-semibold'>{feature.title}</h2>
                            <p className='text-xs leading-relaxed text-muted-foreground'>{feature.desc}</p>
                        </div>
                    ))}
                </section>
            </main>

            <footer className='flex h-sub-bar items-center justify-center text-2xs text-muted-foreground'>
                <p>&copy; 2026 {APP_NAME}</p>
            </footer>
        </div>
    )
}
