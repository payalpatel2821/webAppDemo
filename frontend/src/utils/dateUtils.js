import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(utc)
dayjs.extend(relativeTime)

export function formatDeadline(dateStr) {
  return dayjs(dateStr).format('MMM D, YYYY h:mm A')
}

export function isOverdue(dateStr) {
  return dayjs(dateStr).isBefore(dayjs())
}

export function isToday(dateStr) {
  return dayjs(dateStr).isSame(dayjs(), 'day')
}

export function fromNow(dateStr) {
  return dayjs(dateStr).fromNow()
}
