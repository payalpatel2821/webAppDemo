import { formatDeadline, isOverdue } from '../utils/dateUtils'

const PRIORITY_CONFIG = {
  HIGH: {
    badge: 'bg-red-100 text-red-700 ring-1 ring-red-200',
    border: 'border-l-red-500',
  },
  MEDIUM: {
    badge: 'bg-amber-100 text-amber-700 ring-1 ring-amber-200',
    border: 'border-l-amber-400',
  },
  LOW: {
    badge: 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200',
    border: 'border-l-emerald-400',
  },
}

function PencilIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  )
}

function ClockIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

export default function TaskCard({ task, onToggleComplete, onEdit, onDelete }) {
  const overdue = !task.is_completed && isOverdue(task.deadline)
  const config = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.MEDIUM

  return (
    <div
      className={`bg-white rounded-xl p-4 shadow-sm border-l-4 border border-gray-100 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${
        config.border
      } ${overdue ? 'ring-1 ring-red-200 bg-red-50/20' : ''} ${
        task.is_completed ? 'opacity-60' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Custom circular checkbox */}
        <label className="mt-0.5 cursor-pointer relative flex-shrink-0">
          <input
            type="checkbox"
            checked={task.is_completed}
            onChange={() => onToggleComplete(task.id)}
            className="sr-only"
          />
          <div
            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all duration-200 ${
              task.is_completed
                ? 'bg-indigo-600 border-indigo-600'
                : 'border-gray-300 hover:border-indigo-400'
            }`}
          >
            {task.is_completed && (
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </div>
        </label>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-0.5">
            <p
              className={`font-medium text-gray-800 ${
                task.is_completed ? 'line-through text-gray-400' : ''
              }`}
            >
              {task.title}
            </p>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${config.badge}`}>
              {task.priority}
            </span>
            {overdue && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-600 ring-1 ring-red-200">
                OVERDUE
              </span>
            )}
          </div>

          {task.description && (
            <p className="text-sm text-gray-500 line-clamp-2 mt-0.5">{task.description}</p>
          )}

          <div className="flex items-center gap-1 mt-1.5">
            <ClockIcon className={`w-3.5 h-3.5 ${overdue ? 'text-red-400' : 'text-gray-400'}`} />
            <span className={`text-xs ${overdue ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
              {formatDeadline(task.deadline)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onEdit(task)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
            title="Edit"
          >
            <PencilIcon />
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
            title="Delete"
          >
            <TrashIcon />
          </button>
        </div>
      </div>
    </div>
  )
}
