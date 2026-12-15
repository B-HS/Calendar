import { describe, test, expect } from 'bun:test'
import { eventFormSchema, getEventFormErrors } from '@/entities/calendar/validate'
import { en, ko } from '@/shared/lib/i18n'

const validEvent = {
    title: '회의',
    startDate: '2026-03-15',
    endDate: '2026-03-15',
    groupId: 'work',
    isAllDay: true,
}

describe('eventFormSchema', () => {
    test('유효한 이벤트 데이터를 통과시킨다', () => {
        const result = eventFormSchema.safeParse(validEvent)
        expect(result.success).toBe(true)
    })

    test('선택 필드가 포함된 데이터를 통과시킨다', () => {
        const result = eventFormSchema.safeParse({
            ...validEvent,
            description: '팀 주간 회의',
            location: '회의실 A',
            status: 'confirmed',
            color: 'bg-blue-500',
        })
        expect(result.success).toBe(true)
    })

    test('빈 제목을 거부한다', () => {
        const result = eventFormSchema.safeParse({ ...validEvent, title: '' })
        expect(result.success).toBe(false)
    })

    test('시작일이 종료일보다 늦으면 거부한다', () => {
        const result = eventFormSchema.safeParse({ ...validEvent, startDate: '2026-03-20', endDate: '2026-03-15' })
        expect(result.success).toBe(false)
    })

    test('같은 날 시작 시간이 종료 시간보다 늦으면 거부한다', () => {
        const result = eventFormSchema.safeParse({
            ...validEvent,
            isAllDay: false,
            startTime: '15:00',
            endTime: '14:00',
        })
        expect(result.success).toBe(false)
    })

    test('종일 이벤트는 시간 필드 없이 통과한다', () => {
        const result = eventFormSchema.safeParse(validEvent)
        expect(result.success).toBe(true)
    })

    test('다른 날이면 시간 역전을 허용한다', () => {
        const result = eventFormSchema.safeParse({
            ...validEvent,
            isAllDay: false,
            startDate: '2026-03-15',
            endDate: '2026-03-16',
            startTime: '23:00',
            endTime: '01:00',
        })
        expect(result.success).toBe(true)
    })

    test('잘못된 날짜 형식을 거부한다', () => {
        const result = eventFormSchema.safeParse({ ...validEvent, startDate: '2026/03/15' })
        expect(result.success).toBe(false)
    })

    test('잘못된 시간 형식을 거부한다', () => {
        const result = eventFormSchema.safeParse({ ...validEvent, isAllDay: false, startTime: '9:00' })
        expect(result.success).toBe(false)
    })

    test('100자 초과 제목을 거부한다', () => {
        const result = eventFormSchema.safeParse({ ...validEvent, title: 'a'.repeat(101) })
        expect(result.success).toBe(false)
    })

    test('유효한 status 값만 허용한다', () => {
        expect(eventFormSchema.safeParse({ ...validEvent, status: 'confirmed' }).success).toBe(true)
        expect(eventFormSchema.safeParse({ ...validEvent, status: 'tentative' }).success).toBe(true)
        expect(eventFormSchema.safeParse({ ...validEvent, status: 'cancelled' }).success).toBe(true)
        expect(eventFormSchema.safeParse({ ...validEvent, status: 'invalid' }).success).toBe(false)
    })
})

describe('getEventFormErrors', () => {
    const errorsOf = (input: Record<string, unknown>, locale = ko) => {
        const result = eventFormSchema.safeParse({ ...validEvent, ...input })
        if (result.success) throw new Error('검증이 실패해야 한다')
        return getEventFormErrors(result.error.issues, locale)
    }

    test('빈 제목은 제목 필드에 제목 입력 문구를 붙인다', () => {
        expect(errorsOf({ title: '' })).toEqual({ title: ko.titleRequired })
    })

    test('길이 초과는 해당 필드에 스키마의 최대 길이를 담은 문구를 붙인다', () => {
        expect(errorsOf({ title: 'a'.repeat(101) })).toEqual({ title: ko.maxLengthExceeded(100) })
        expect(errorsOf({ description: 'a'.repeat(501) })).toEqual({ description: ko.maxLengthExceeded(500) })
        expect(errorsOf({ location: 'a'.repeat(201) })).toEqual({ location: ko.maxLengthExceeded(200) })
    })

    test('종료일이 시작일보다 앞이면 종료일 필드에 문구를 붙인다', () => {
        expect(errorsOf({ startDate: '2026-03-20', endDate: '2026-03-15' })).toEqual({ endDate: ko.endDateBeforeStartDate })
    })

    test('같은 날 종료 시간이 시작 시간보다 늦지 않으면 종료 시간 필드에 문구를 붙인다', () => {
        expect(errorsOf({ isAllDay: false, startTime: '15:00', endTime: '14:00' })).toEqual({ endTime: ko.endTimeBeforeStartTime })
        expect(errorsOf({ isAllDay: false, startTime: '15:00', endTime: '15:00' })).toEqual({ endTime: ko.endTimeBeforeStartTime })
    })

    test('날짜 형식 오류는 해당 날짜 필드에 날짜 문구를 붙인다', () => {
        expect(errorsOf({ startDate: '' })).toEqual({ startDate: ko.invalidDate })
        expect(errorsOf({ endDate: '2026/03/15' })).toEqual({ endDate: ko.invalidDate })
    })

    test('시간 형식 오류는 해당 시간 필드에 시간 문구를 붙인다', () => {
        expect(errorsOf({ isAllDay: false, startTime: '', endTime: '10:00' })).toEqual({ startTime: ko.invalidTime })
        expect(errorsOf({ isAllDay: false, startTime: '09:00', endTime: '9:30' })).toEqual({ endTime: ko.invalidTime })
    })

    test('대응 문구가 없는 실패도 필드 키에 일반 문구로 남는다', () => {
        expect(errorsOf({ status: 'invalid' })).toEqual({ status: ko.invalidValue })
    })

    test('여러 필드가 함께 실패하면 필드마다 문구를 붙인다', () => {
        expect(errorsOf({ title: '', description: 'a'.repeat(501), startDate: '2026-03-20', endDate: '2026-03-15' })).toEqual({
            title: ko.titleRequired,
            description: ko.maxLengthExceeded(500),
            endDate: ko.endDateBeforeStartDate,
        })
    })

    test('넘긴 로케일의 문구를 쓴다', () => {
        expect(errorsOf({ title: '' }, en)).toEqual({ title: en.titleRequired })
    })

    test('스키마 자체의 문구는 서버 경로를 위해 바꾸지 않는다', () => {
        const result = eventFormSchema.safeParse({ ...validEvent, startDate: '2026-03-20', endDate: '2026-03-15' })
        expect(result.error?.issues.map((issue) => issue.message)).toEqual(['Start date must be before or equal to end date'])
    })
})
