import { useEffect, useState } from 'react'
import { useTask } from '../context/TaskContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/NotificationToast'
import FilterBar from '../components/FilterBar'
import TaskCard from '../components/TaskCard'
import TaskFormModal from '../components/TaskFormModal'
import DeleteConfirmationModal from '../components/DeleteConfirmationModal'
import Loader from '../components/Loader'

export default function Dashboard() {
  const {
    tasks, pagination, filter, sort, loading,
    setFilter, setSort,
    fetchTasks, createTask, updateTask, deleteTask, toggleComplete,
  } = useTask()
  const { user } = useAuth()
  const toast = useToast()

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [deletingTaskId, setDeletingTaskId] = useState(null)

  const dateStr = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  const firstName = user?.name?.split(' ')[0] || 'there'

  useEffect(() => {
    fetchTasks().catch(() => toast.error('Failed to load tasks.'))
  }, [filter, sort])

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter)
    fetchTasks({ filter: newFilter, sort })
  }

  const handleSortChange = (newSort) => {
    setSort(newSort)
    fetchTasks({ filter, sort: newSort })
  }

  const handleCreate = async (payload) => {
    try {
      await createTask(payload)
      toast.success('Task created!')
    } catch (err) {
      throw err
    }
  }

  const handleUpdate = async (payload) => {
    try {
      await updateTask(editingTask.id, payload)
      toast.success('Task updated!')
    } catch (err) {
      throw err
    }
  }

  const handleDeleteConfirm = async () => {
    try {
      await deleteTask(deletingTaskId)
      toast.success('Task deleted.')
    } catch {
      toast.error('Failed to delete task.')
    } finally {
      setDeletingTaskId(null)
    }
  }

  const handleToggleComplete = async (id) => {
    try {
      await toggleComplete(id)
    } catch {
      toast.error('Failed to update task.')
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Gradient header */}
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl p-6 mb-6 shadow-lg shadow-indigo-200/50 relative overflow-hidden">
        <div className="absolute -top-8 -right-8 w-32 h-32 bg-white/10 rounded-full" />
        <div className="absolute -bottom-6 -right-4 w-20 h-20 bg-white/5 rounded-full" />
        <div className="relative flex items-start justify-between">
          <div>
            <p className="text-indigo-200 text-sm">{dateStr}</p>
            <h1 className="text-white text-2xl font-bold mt-0.5">Hi, {firstName}!</h1>
            <p className="text-indigo-200 text-sm mt-1">
              {pagination.total === 0
                ? 'No tasks yet. Add your first task!'
                : `You have ${pagination.total} task${pagination.total !== 1 ? 's' : ''}.`}
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-white text-indigo-600 font-semibold px-4 py-2 rounded-xl text-sm hover:bg-indigo-50 transition-colors shadow-sm flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            New Task
          </button>
        </div>
      </div>

      <FilterBar
        filter={filter}
        sort={sort}
        onFilterChange={handleFilterChange}
        onSortChange={handleSortChange}
      />

      {loading ? (
        <Loader />
      ) : tasks.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-gray-600 font-medium">No tasks found</p>
          <p className="text-sm text-gray-400 mt-1">
            {filter === 'all' ? 'Create your first task to get started.' : 'Try a different filter.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onToggleComplete={handleToggleComplete}
              onEdit={(t) => setEditingTask(t)}
              onDelete={(id) => setDeletingTaskId(id)}
            />
          ))}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => fetchTasks({ filter, sort, page: p })}
              className={`w-8 h-8 rounded-lg text-sm font-medium ${
                p === pagination.page
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                  : 'bg-white text-gray-600 hover:bg-indigo-50 border border-gray-200'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {showCreateModal && (
        <TaskFormModal
          task={null}
          onSave={handleCreate}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {editingTask && (
        <TaskFormModal
          task={editingTask}
          onSave={handleUpdate}
          onClose={() => setEditingTask(null)}
        />
      )}

      {deletingTaskId && (
        <DeleteConfirmationModal
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeletingTaskId(null)}
        />
      )}
    </div>
  )
}
