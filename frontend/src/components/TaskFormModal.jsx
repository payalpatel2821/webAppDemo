import { useEffect, useState } from 'react'
import DateTimePicker from './DateTimePicker'

const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH']

function toLocalDatetimeInput(isoString) {
  if (!isoString) return ''
  const d = new Date(isoString)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function TaskFormModal({ task, onSave, onClose }) {
  const isEdit = !!task

  const [title, setTitle] = useState(task?.title || '')
  const [description, setDescription] = useState(task?.description || '')
  const [priority, setPriority] = useState(task?.priority || 'MEDIUM')
  const [deadline, setDeadline] = useState(
    task ? toLocalDatetimeInput(task.deadline) : ''
  )
  const [reminderEnabled, setReminderEnabled] = useState(task?.reminder_enabled || false)
  const [reminderOffset, setReminderOffset] = useState(task?.reminder_offset_minutes || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!title.trim()) { setError('Title is required.'); return }
    if (!deadline) { setError('Deadline is required.'); return }
    if (new Date(deadline) <= new Date()) { setError('Deadline must be in the future.'); return }
    if (reminderEnabled && !reminderOffset) { setError('Reminder offset required when reminder is enabled.'); return }

    setLoading(true)
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        priority,
        deadline: new Date(deadline).toISOString(),
        reminder_enabled: reminderEnabled,
        reminder_offset_minutes: reminderEnabled ? parseInt(reminderOffset, 10) : null,
      }
      await onSave(payload)
      onClose()
    } catch (err) {
      const msg = err.response?.data?.detail || 'Something went wrong.'
      setError(typeof msg === 'string' ? msg : 'Validation error.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md overflow-visible">
        <h2 className="text-lg font-bold text-gray-900 mb-5">
          {isEdit ? 'Edit Task' : 'New Task'}
        </h2>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-4">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent shadow-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent shadow-sm resize-none"
            />
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent shadow-sm"
              >
                {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Deadline *</label>
              <DateTimePicker
                value={deadline}
                onChange={(val) => setDeadline(val)}
                placeholder="Pick date & time"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="accent-indigo-600"
              />
              <span className="text-sm text-gray-700">Enable reminder</span>
            </label>
            {reminderEnabled && (
              <div className="mt-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Remind me (minutes before deadline)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={reminderOffset}
                  onChange={(e) => setReminderOffset(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent shadow-sm"
                  placeholder="e.g. 30"
                />
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl hover:bg-gray-50 text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-indigo-600 to-violet-600 text-white py-2.5 rounded-xl hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 text-sm font-semibold transition-all shadow-sm"
            >
              {loading ? 'Saving\u2026' : isEdit ? 'Save changes' : 'Create task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
