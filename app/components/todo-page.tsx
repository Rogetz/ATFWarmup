"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../utils/supabase/client";



type TodoItem = {
  id: string
  list_id: string
  text: string
  is_done: boolean
  created_at: string
}

type TodoList = {
  id: string
  name: string
  created_at: string
  items: TodoItem[]
}

export default function ListsDashboardPage() {
  const router = useRouter()
  const [supabase] = useState(() => createClient())

  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [lists, setLists] = useState<TodoList[]>([])
  const [selectedListId, setSelectedListId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [newListName, setNewListName] = useState('')
  const [renamingListId, setRenamingListId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [confirmDeleteListId, setConfirmDeleteListId] = useState<string | null>(null)

  const [newItemText, setNewItemText] = useState('')
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [editItemValue, setEditItemValue] = useState('')

  const fetchLists = useCallback(async () => {
    setError(null)
    const { data, error: fetchError } = await supabase
      .from('lists')
      .select('id, name, created_at, items ( id, list_id, text, is_done, created_at )')
      .order('created_at', { ascending: true })

    if (fetchError) {
      setError(fetchError.message)
      setLoading(false)
      return
    }

    const formatted: TodoList[] = (data ?? []).map((list) => ({
      ...list,
      items: (list.items ?? []).sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      ),
    }))

    setLists(formatted)
    setSelectedListId((prev) => {
      if (prev && formatted.some((l) => l.id === prev)) return prev
      return formatted.length > 0 ? formatted[0].id : null
    })
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setUserEmail(user.email ?? null)
      await fetchLists()
    }
    init()
  }, [supabase, router, fetchLists])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newListName.trim()
    if (!trimmed) return

    setError(null)
    const { data, error: insertError } = await supabase
      .from('lists')
      .insert([{ name: trimmed }])
      .select('id, name, created_at')
      .single()

    if (insertError) return setError(insertError.message)

    const createdList: TodoList = { ...data, items: [] }
    setLists((prev) => [...prev, createdList])
    setSelectedListId(createdList.id)
    setNewListName('')
  }

  const handleRenameList = async (listId: string) => {
    const trimmed = renameValue.trim()
    if (!trimmed) return

    setError(null)
    const { error: updateError } = await supabase
      .from('lists')
      .update({ name: trimmed })
      .eq('id', listId)

    if (updateError) return setError(updateError.message)

    setLists((prev) => prev.map((l) => (l.id === listId ? { ...l, name: trimmed } : l)))
    setRenamingListId(null)
  }

  const handleDeleteList = async (listId: string) => {
    setError(null)
    const { error: deleteError } = await supabase.from('lists').delete().eq('id', listId)
    if (deleteError) return setError(deleteError.message)

    setLists((prev) => {
      const updated = prev.filter((l) => l.id !== listId)
      if (selectedListId === listId) {
        setSelectedListId(updated.length > 0 ? updated[0].id : null)
      }
      return updated
    })
    setConfirmDeleteListId(null)
  }

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedListId) return
    const trimmed = newItemText.trim()
    if (!trimmed) return

    setError(null)
    const { data, error: insertError } = await supabase
      .from('items')
      .insert([{ list_id: selectedListId, text: trimmed }])
      .select('id, list_id, text, is_done, created_at')
      .single()

    if (insertError) return setError(insertError.message)

    setLists((prev) =>
      prev.map((l) => (l.id === selectedListId ? { ...l, items: [...l.items, data] } : l))
    )
    setNewItemText('')
  }

  const handleToggleItem = async (item: TodoItem) => {
    setError(null)
    const nextDone = !item.is_done
    const { error: updateError } = await supabase
      .from('items')
      .update({ is_done: nextDone })
      .eq('id', item.id)

    if (updateError) return setError(updateError.message)

    setLists((prev) =>
      prev.map((l) =>
        l.id === item.list_id
          ? { ...l, items: l.items.map((i) => (i.id === item.id ? { ...i, is_done: nextDone } : i)) }
          : l
      )
    )
  }

  const handleSaveItemEdit = async (item: TodoItem) => {
    const trimmed = editItemValue.trim()
    if (!trimmed) return

    setError(null)
    const { error: updateError } = await supabase
      .from('items')
      .update({ text: trimmed })
      .eq('id', item.id)

    if (updateError) return setError(updateError.message)

    setLists((prev) =>
      prev.map((l) =>
        l.id === item.list_id
          ? { ...l, items: l.items.map((i) => (i.id === item.id ? { ...i, text: trimmed } : i)) }
          : l
      )
    )
    setEditingItemId(null)
  }

  const handleDeleteItem = async (item: TodoItem) => {
    setError(null)
    const { error: deleteError } = await supabase.from('items').delete().eq('id', item.id)
    if (deleteError) return setError(deleteError.message)

    setLists((prev) =>
      prev.map((l) =>
        l.id === item.list_id ? { ...l, items: l.items.filter((i) => i.id !== item.id) } : l
      )
    )
  }

  const activeList = lists.find((l) => l.id === selectedListId) ?? null
  const openItems = activeList ? activeList.items.filter((i) => !i.is_done) : []
  const doneItems = activeList ? activeList.items.filter((i) => i.is_done) : []
  return (
    <main className="min-h-screen bg-gray-100 text-gray-900 py-6 px-4">
      <div className="max-w-5xl mx-auto">
        <header className="flex items-center justify-between bg-white px-6 py-4 rounded-xl shadow-sm mb-5">
          <div>
            <h1 className="text-xl font-bold mb-2"><span className="text-white px-3 py-2 mr-4 bg-green-600 rounded-lg">SIHA</span></h1>
            {userEmail && <p className="text-xs text-gray-500">Signed in as {userEmail}</p>}
          </div>
          <button
            onClick={handleLogout}
            className="bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-700 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
          >
            Log Out
          </button>
        </header>

        {error && (
          <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-center py-12 text-gray-500 text-sm">Loading your lists...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <section className="md:col-span-5 bg-white rounded-xl p-5 shadow-sm">
              <h2 className="text-base font-bold mb-3.5">Your To-do Lists ({lists.length})</h2>

              <form onSubmit={handleCreateList} className="flex gap-2 mb-4">
                <input
                  type="text"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder="New list name..."
                  className="flex-1 min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-lg text-sm font-semibold cursor-pointer"
                >
                  Create
                </button>
              </form>

              {lists.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">No lists yet.</p>
              ) : (
                <ul className="space-y-2">
                  {lists.map((list) => {
                    const openCount = list.items.filter((i) => !i.is_done).length
                    const selected = list.id === selectedListId
                    return (
                      <li
                        key={list.id}
                        className={selected ? 'rounded-lg border p-3 border-emerald-500 bg-emerald-50/60' : 'rounded-lg border p-3 border-gray-200 bg-gray-50'}
                      >
                        {renamingListId === list.id && (
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              className="flex-1 min-w-0 border border-emerald-500 bg-white rounded px-2 py-1 text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => handleRenameList(list.id)}
                              className="bg-emerald-600 text-white px-2.5 py-1 rounded text-xs font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingListId(null)}
                              className="bg-gray-200 text-gray-700 px-2 py-1 rounded text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        )}

                        {confirmDeleteListId === list.id && (
                          <div className="text-xs">
                            <p className="text-red-700 font-medium mb-2">Delete {list.name}?</p>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleDeleteList(list.id)}
                                className="bg-red-600 text-white px-2.5 py-1 rounded font-semibold cursor-pointer"
                              >
                                Yes, Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteListId(null)}
                                className="bg-gray-200 text-gray-700 px-2.5 py-1 rounded cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}

                        {renamingListId !== list.id && confirmDeleteListId !== list.id && (
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedListId(list.id)}
                              className="flex-1 flex items-center justify-between gap-2 text-left cursor-pointer min-w-0"
                            >
                              <span className="text-sm font-semibold truncate">{list.name}</span>
                              <span className={openCount > 0 ? 'text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-600 text-white shrink-0' : 'text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 shrink-0'}>
                                {openCount} open
                              </span>
                            </button>
                            <div className="flex gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setRenamingListId(list.id)
                                  setRenameValue(list.name)
                                  setConfirmDeleteListId(null)
                                }}
                                className="border border-gray-300 rounded px-2 py-0.5 text-xs text-gray-700 hover:bg-gray-100 cursor-pointer"
                              >
                                Rename
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteListId(list.id)
                                  setRenamingListId(null)
                                }}
                                className="border border-red-200 rounded px-2 py-0.5 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
            <section className="md:col-span-7 bg-green-100 rounded-xl p-5 shadow-sm">
              {!activeList ? (
                <p className="text-center py-10 text-gray-500 text-sm">
                  Select or create a list on the left to manage its items.
                </p>
              ) : (
                <div>
                  <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-4">
                    <h2 className="text-lg  text-white font-bold">{activeList.name}</h2>
                    <span className="text-xs font-semibold text-emerald-700">
                      {openItems.length} open · {doneItems.length} done
                    </span>
                  </div>

                  <form onSubmit={handleAddItem} className="flex gap-2 mb-5">
                    <input
                      type="text"
                      value={newItemText}
                      onChange={(e) => setNewItemText(e.target.value)}
                      placeholder="Add a new item..."
                      className="flex-1 min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer"
                    >
                      Add Item
                    </button>
                  </form>

                  {activeList.items.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-8">No items yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {[...openItems, ...doneItems].map((item) => (
                        <li
                          key={item.id}
                          className={item.is_done ? 'flex items-center justify-between gap-2.5 p-3 rounded-lg border border-gray-200 bg-gray-100 opacity-75' : 'flex items-center justify-between gap-2.5 p-3 rounded-lg border border-gray-200 bg-white'}
                        >
                          {editingItemId === item.id ? (
                            <div className="flex gap-1.5 flex-1">
                              <input
                                type="text"
                                value={editItemValue}
                                onChange={(e) => setEditItemValue(e.target.value)}
                                className="flex-1 min-w-0 border border-emerald-500 rounded px-2 py-1 text-sm"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveItemEdit(item)}
                                className="bg-emerald-600 text-white px-2.5 py-1 rounded text-xs font-semibold cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingItemId(null)}
                                className="bg-gray-200 text-gray-700 px-2 py-1 rounded text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2.5 flex-1 min-w-0">
                              <label className="flex items-center gap-2.5 flex-1 cursor-pointer min-w-0">
                                <input
                                  type="checkbox"
                                  checked={item.is_done}
                                  onChange={() => handleToggleItem(item)}
                                  className="w-4 h-4 accent-emerald-600 cursor-pointer shrink-0"
                                />
                                <span className={item.is_done ? 'text-sm break-words line-through text-gray-500' : 'text-sm break-words text-gray-900'}>
                                  {item.text}
                                </span>
                              </label>
                              <div className="flex gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingItemId(item.id)
                                    setEditItemValue(item.text)
                                  }}
                                  className="border border-gray-300 rounded px-2 py-0.5 text-xs text-gray-700 hover:bg-gray-100 cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem(item)}
                                  className="border border-red-200 rounded px-2 py-0.5 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  )
}
