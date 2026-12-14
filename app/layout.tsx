import type { Metadata } from 'next'
import { Toaster } from '@sharpening/shadcn/components/toast'
import { TooltipProvider } from '@sharpening/shadcn/components/tooltip'
import { ThemeProvider } from '@/shared/ui/theme-provider'
import './globals.css'

const SITE_NAME = 'BCalendar'
const SITE_DESCRIPTION = 'CalDAV 기반 캘린더 애플리케이션'
const SITE_URL = 'https://calendar.gumyo.net'
const TOOLTIP_DELAY_MS = 200

export const metadata: Metadata = {
    title: {
        default: SITE_NAME,
        template: `%s | ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    metadataBase: new URL(SITE_URL),
    icons: {
        icon: '/favicon.ico',
    },
    openGraph: {
        title: SITE_NAME,
        description: SITE_DESCRIPTION,
        siteName: SITE_NAME,
        url: SITE_URL,
        locale: 'ko_KR',
        type: 'website',
        images: [{ url: '/favicon.ico' }],
    },
    twitter: {
        card: 'summary',
        title: SITE_NAME,
        description: SITE_DESCRIPTION,
        images: ['/favicon.ico'],
    },
    robots: {
        index: true,
        follow: true,
    },
}

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode
}>) {
    return (
        <html lang='ko' data-scroll-behavior='smooth' data-palette='neutral' data-radius='micro' suppressHydrationWarning>
            <body className='tabular-nums'>
                <ThemeProvider>
                    <TooltipProvider delayDuration={TOOLTIP_DELAY_MS}>{children}</TooltipProvider>
                    <Toaster />
                </ThemeProvider>
            </body>
        </html>
    )
}
