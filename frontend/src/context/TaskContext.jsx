import { createContext, useContext, useState, useCallback } from 'react'
import api from '../services/api'

const TaskContext = createContext(null)

export function TaskProvider({ children }) {
  const [tasks, setTasks] = useState([])
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 50, pages: 1 })
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('created_at')
  const [loading, setLoading] = useState(false)

  const fetchTasks = useCallback(async (params = {}) => {
    setLoading(true)
    try {
      const { data } = await api.get('/api/tasks', {
        params: {
          filter: params.filter || filter,
          sort: params.sort || sort,
          page: params.page || 1,
          limit: 50,
        },
      })
      setTasks(data.items)
      setPagination({ total: data.total, page: data.page, limit: data.limit, pages: data.pages })
    } finally {
      setLoading(false)
    }
  }, [filter, sort])

  const createTask = async (payload) => {
    const { data } = await api.post('/api/tasks', payload)
    setTasks((prev) => [data, ...prev])
    return data
  }

  const updateTask = async (id, payload) => {
    const { data } = await api.put(`/api/tasks/${id}`, payload)
    setTasks((prev) => prev.map((t) => (t.id === id ? data : t)))
    return data
  }

  const deleteTask = async (id) => {
    await api.delete(`/api/tasks/${id}`)
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }

  const toggleComplete = async (id) => {
    const { data } = await api.patch(`/api/tasks/${id}/complete`)
    setTasks((prev) => prev.map((t) => (t.id === id ? data : t)))
    return data
  }

  return (
    <TaskContext.Provider
      value={{
        tasks, pagination, filter, sort, loading,
        setFilter, setSort,
        fetchTasks, createTask, updateTask, deleteTask, toggleComplete,
      }}
    >
      {children}
    </TaskContext.Provider>
  )
}

export function useTask() {
  return useContext(TaskContext)
}
