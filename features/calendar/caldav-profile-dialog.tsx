'use client'

import {
    CALDAV_DEFAULT_NAME,
    CALDAV_DEFAULT_PORT,
    CALDAV_DEFAULT_USERNAME,
    CALDAV_IDENTIFIER_PREFIX,
    CALDAV_MIME_TYPE,
    CALDAV_ORGANIZATION,
    CALDAV_PAYLOAD_TYPE,
    CALDAV_PROFILE_PREFIX,
    CALDAV_PROFILE_TYPE,
    CALDAV_PROXY_HOST,
} from '@/shared/constant/caldav'
import { Button } from '@sharpening/shadcn/components/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/shadcn/components/dialog'
import { Field } from '@sharpening/shadcn/components/field'
import { Input } from '@sharpening/shadcn/components/input'
import { Label } from '@sharpening/shadcn/components/label'
import { type FC, useState } from 'react'

import type { CalendarLocale } from '@/entities/calendar/types'
import { useCalendar } from '@/shared/hooks/use-calendar'

type CaldavProfileDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    caldavUrl: string
    token: string
    defaultName?: string
}

const escapeXml = (str: string) =>
    str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

const generateMobileconfig = (config: {
    name: string
    description: string
    caldavUrl: string
    username: string
    password: string
    locale: CalendarLocale
}) => {
    const uuid = () => crypto.randomUUID()
    const name = escapeXml(config.name)
    const description = escapeXml(config.description || config.name)
    const fullDescription = escapeXml(config.description || config.locale.caldavAccountSetup(config.name))
    const username = escapeXml(config.username)
    const password = escapeXml(config.password)
    const parsedUrl = new URL(config.caldavUrl)
    const hostname = escapeXml(parsedUrl.hostname)
    const port = parsedUrl.port || CALDAV_DEFAULT_PORT
    const principalPath = escapeXml(parsedUrl.pathname)

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>PayloadContent</key>
    <array>
        <dict>
            <key>CalDAVAccountDescription</key>
            <string>${description}</string>
            <key>CalDAVHostName</key>
            <string>${hostname}</string>
            <key>CalDAVPort</key>
            <integer>${port}</integer>
            <key>CalDAVPrincipalURL</key>
            <string>${principalPath}</string>
            <key>CalDAVUseSSL</key>
            <${config.caldavUrl.startsWith('https') ? 'true' : 'false'}/>
            <key>CalDAVUsername</key>
            <string>${username}</string>
            <key>CalDAVPassword</key>
            <string>${password}</string>
            <key>PayloadDisplayName</key>
            <string>${name}</string>
            <key>PayloadIdentifier</key>
            <string>${CALDAV_IDENTIFIER_PREFIX}.${uuid()}</string>
            <key>PayloadType</key>
            <string>${CALDAV_PAYLOAD_TYPE}</string>
            <key>PayloadUUID</key>
            <string>${uuid()}</string>
            <key>PayloadVersion</key>
            <integer>1</integer>
        </dict>
    </array>
    <key>PayloadDisplayName</key>
    <string>${name}</string>
    <key>PayloadDescription</key>
    <string>${fullDescription}</string>
    <key>PayloadIdentifier</key>
    <string>${CALDAV_PROFILE_PREFIX}.${uuid()}</string>
    <key>PayloadOrganization</key>
    <string>${CALDAV_ORGANIZATION}</string>
    <key>PayloadRemovalDisallowed</key>
    <false/>
    <key>PayloadType</key>
    <string>${CALDAV_PROFILE_TYPE}</string>
    <key>PayloadUUID</key>
    <string>${uuid()}</string>
    <key>PayloadVersion</key>
    <integer>1</integer>
</dict>
</plist>`

    return xml
}

const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
}

export const CaldavProfileDialog: FC<CaldavProfileDialogProps> = ({ open, onOpenChange, caldavUrl, token, defaultName }) => {
    const { locale } = useCalendar()

    const proxiedCaldavUrl = CALDAV_PROXY_HOST ? caldavUrl.replace(new URL(caldavUrl).host, CALDAV_PROXY_HOST) : caldavUrl

    const serverAddress = (() => {
        try {
            const url = new URL(proxiedCaldavUrl)
            return url.port ? `${url.hostname}:${url.port}` : url.hostname
        } catch {
            return proxiedCaldavUrl
        }
    })()

    const [name, setName] = useState(defaultName ?? CALDAV_DEFAULT_NAME)
    const [description, setDescription] = useState('')

    const handleDownload = () => {
        const xml = generateMobileconfig({
            name,
            description,
            caldavUrl: proxiedCaldavUrl,
            username: CALDAV_DEFAULT_USERNAME,
            password: token,
            locale,
        })
        downloadFile(xml, `${name}.mobileconfig`, CALDAV_MIME_TYPE)
        onOpenChange(false)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogHeader>
                    <DialogTitle>{locale.saveCaldavProfile}</DialogTitle>
                </DialogHeader>
                <div className='grid min-h-0 gap-4 overflow-y-auto p-4'>
                    <Field>
                        <Label htmlFor='caldav-name'>{locale.calendarName}</Label>
                        <Input id='caldav-name' value={name} onChange={(e) => setName(e.target.value)} placeholder={CALDAV_DEFAULT_NAME} />
                    </Field>
                    <Field>
                        <Label htmlFor='caldav-description'>{locale.description}</Label>
                        <Input
                            id='caldav-description'
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={locale.calendarDescriptionOptional}
                        />
                    </Field>
                    <Field>
                        <Label htmlFor='caldav-server-address' className='text-muted-foreground'>
                            {locale.serverAddress}
                        </Label>
                        <Input id='caldav-server-address' value={serverAddress} readOnly className='text-muted-foreground' />
                    </Field>
                    <Field>
                        <Label htmlFor='caldav-token' className='text-muted-foreground'>
                            {locale.passwordToken}
                        </Label>
                        <Input id='caldav-token' value={token} readOnly className='font-mono text-muted-foreground' />
                    </Field>
                </div>
                <DialogFooter>
                    <Button variant='ghost' size='sm' onClick={() => onOpenChange(false)}>
                        {locale.cancel}
                    </Button>
                    <Button size='sm' onClick={handleDownload} disabled={!name.trim()}>
                        {locale.save}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
