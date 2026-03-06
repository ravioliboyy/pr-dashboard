"use client"

import { useEffect, useMemo, useState } from "react"
import { supabase } from "../../lib/supabase"
import { DndContext, DragOverlay, useDraggable, useDroppable } from "@dnd-kit/core"

const SCHOOLS = [
  "Arts, Media and Communication",
  "Criminology, Sociology and Social Policy",
  "Education",
  "Heritage and Culture",
  "History, Politics and International Relations",
  "Law",
  "Other",
]

const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
]

function monthNameFromDate(due_date) {
  const d = new Date(due_date)
  return d.toLocaleString("en-GB", { month: "long" })
}

function dayOfMonth(due_date) {
  return new Date(due_date).getDate()
}

// white cards with thin coloured status rail
function statusClass(status) {
  switch ((status || "").toLowerCase()) {
    case "complete":
      return "border-l-4 border-green-500"
    case "pending":
      return "border-l-4 border-amber-500"
    case "in progress":
      return "border-l-4 border-blue-500"
    case "delayed":
      return "border-l-4 border-red-500"
    default:
      return "border-l-4 border-gray-300"
  }
}

function statusPill(status) {
  switch ((status || "").toLowerCase()) {
    case "complete":
      return "bg-green-100 text-green-800"
    case "pending":
      return "bg-amber-100 text-amber-800"
    case "in progress":
      return "bg-blue-100 text-blue-800"
    case "delayed":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-700"
  }
}

function isoDateForMonth(monthName, day, year = new Date().getFullYear()) {
  const monthIndex = MONTHS.indexOf(monthName)
  const dayNum = Number(day)
  const d = new Date(Date.UTC(year, monthIndex, dayNum))
  const yyyy = d.getUTCFullYear()
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0")
  const dd = String(d.getUTCDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

// --- DnD helpers ---
function droppableId(month, school) {
  return `cell__${month}__${school}`
}

function parseDroppableId(id) {
  const parts = String(id).split("__")
  return { month: parts[1], school: parts.slice(2).join("__") }
}

function DraggableCard({ project, onClick, hideWhileDragging = false }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: project.id,
  })

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined

  const statusText = (project.status || "pending").toLowerCase()

  return (
    <div
      ref={setNodeRef}
      style={style}
      // IMPORTANT: keep drag listeners on the card container,
      // but we’ll stopPropagation on the pencil so it doesn’t drag.
      {...listeners}
      {...attributes}
      className={[
        "relative bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm",
        "shadow-sm hover:shadow-md hover:-translate-y-[1px] transition",
        "cursor-grab active:cursor-grabbing",
        "text-gray-900",
        hideWhileDragging && isDragging ? "opacity-0" : isDragging ? "opacity-60" : "",
        statusClass(project.status),
      ].join(" ")}
      title="Drag to move"
    >
      {/* Pencil edit button */}
     <button
  type="button"
  onClick={(e) => {
    e.stopPropagation()
    e.preventDefault()
    onClick()
  }}
  onPointerDown={(e) => {
    e.stopPropagation()
  }}
  className="absolute top-2 right-2 h-7 w-7 inline-flex items-center justify-center rounded-md border border-gray-200 bg-white text-gray-600 hover:text-gray-900 hover:bg-gray-50"
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className="h-4 w-4 rotate-180"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M12 20h9"/>
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
  </svg>
</button>

      <div className="flex items-center justify-between gap-2 mb-1 pr-8">
        <div className="text-xs font-semibold text-gray-400 tracking-wide">
          {dayOfMonth(project.due_date)}
        </div>
        <div className={`text-[11px] px-2 py-0.5 rounded-full ${statusPill(statusText)}`}>
          {statusText}
        </div>
      </div>

      <div className="font-semibold text-[14px] text-gray-900 leading-snug">
        {project.title}
      </div>

      <div className="text-xs text-gray-500 mt-1">
        {project.academic_lead}
      </div>
    </div>
  )
}

function DroppableCell({ id, children, onClick }) {
  const { isOver, setNodeRef } = useDroppable({ id })
  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={onClick}
      className={[
        "text-left focus:outline-none",
        "border-l border-b border-gray-200",
        "p-3 min-h-[160px]",
        "bg-gray-50/60",
        "hover:bg-gray-50",
        isOver ? "ring-2 ring-blue-200 bg-white" : "",
      ].join(" ")}
      title="Click to add • Drop a card to move"
    >
      {children}
    </button>
  )
}

function ModalShell({ title, subtitle, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4 z-50">
      <div className="w-full max-w-lg rounded-2xl bg-white border border-gray-200 shadow-xl">
        <div className="flex items-start justify-between gap-4 p-4 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
            {subtitle && <p className="text-sm text-gray-600">{subtitle}</p>}
          </div>
          <button
            className="text-sm px-2 py-1 rounded-md hover:bg-gray-100 text-gray-700"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}

function Input({ label, value, onChange, placeholder }) {
  return (
    <label className="text-sm">
      <div className="mb-1 font-medium text-gray-800">{label}</div>
      <input
        className="w-full border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-200"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
    </label>
  )
}

function Select({ label, value, onChange, children }) {
  return (
    <label className="text-sm">
      <div className="mb-1 font-medium text-gray-800">{label}</div>
      <select
        className="w-full border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
        value={value}
        onChange={onChange}
      >
        {children}
      </select>
    </label>
  )
}

export default function Home() {
  function openQuickAdd() {
  const currentMonth = new Date().toLocaleString("en-GB", { month: "long" })
  const month = MONTHS.includes(currentMonth) ? currentMonth : "January"
  const school = SCHOOLS.includes("Other") ? "Other" : SCHOOLS[0]

  openAddModal(month, school)
}
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)

  // DnD overlay
  const [activeDragId, setActiveDragId] = useState(null)

  // Modal state
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [activeMonth, setActiveMonth] = useState(null)
  const [activeSchool, setActiveSchool] = useState(null)
  const [editingProject, setEditingProject] = useState(null)

  // Form state
  const [title, setTitle] = useState("")
  const [academicLead, setAcademicLead] = useState("")
  const [day, setDay] = useState("1")
  const [status, setStatus] = useState("pending")
  const [saving, setSaving] = useState(false)

  async function loadProjects() {
    setLoading(true)
    setErrorMsg(null)

    const { data, error } = await supabase.from("projects").select("*")

    if (error) {
      setErrorMsg(error.message || "Unknown error")
      setProjects([])
    } else {
      setProjects(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadProjects()
  }, [])

  const projectById = useMemo(() => {
    const m = new Map()
    for (const p of projects) m.set(p.id, p)
    return m
  }, [projects])

  const grouped = useMemo(() => {
    const map = new Map()
    for (const p of projects) {
      const month = monthNameFromDate(p.due_date)
      const key = `${month}__${p.school}`
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(p)
    }
    for (const [key, arr] of map.entries()) {
      arr.sort((a, b) => dayOfMonth(a.due_date) - dayOfMonth(b.due_date))
      map.set(key, arr)
    }
    return map
  }, [projects])

  function openAddModal(month, school) {
    setActiveMonth(month)
    setActiveSchool(school)
    setTitle("")
    setAcademicLead("")
    setDay("")
    setStatus("pending")
    setIsAddOpen(true)
  }

  function openEditModal(project, month, school) {
    setEditingProject(project)
    setActiveMonth(month)
    setActiveSchool(school)
    setTitle(project.title || "")
    setAcademicLead(project.academic_lead || "")
    setDay(String(dayOfMonth(project.due_date)))
    setStatus((project.status || "pending").toLowerCase())
    setIsEditOpen(true)
  }

  function validateForm() {
    const dayNum = Number(day)
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 31) {
      alert("Day must be a number between 1 and 31.")
      return null
    }
    if (!title.trim()) {
      alert("Please enter a project title.")
      return null
    }
    return dayNum
  }

  async function createProject(e) {
    e.preventDefault()
    if (!activeMonth || !activeSchool) return

    const dayNum = validateForm()
    if (!dayNum) return

    setSaving(true)
    setErrorMsg(null)

    const due_date = isoDateForMonth(activeMonth, dayNum)

    const { error } = await supabase.from("projects").insert({
      title: title.trim(),
      academic_lead: academicLead.trim(),
      school: activeSchool,
      due_date,
      status,
    })

    setSaving(false)

    if (error) {
      setErrorMsg(error.message || "Failed to create project")
      return
    }

    setIsAddOpen(false)
    await loadProjects()
  }

  async function updateProject(e) {
    e.preventDefault()
    if (!editingProject) return

    const dayNum = validateForm()
    if (!dayNum) return

    setSaving(true)
    setErrorMsg(null)

    const due_date = isoDateForMonth(activeMonth, dayNum)

    const { error } = await supabase
      .from("projects")
      .update({
        title: title.trim(),
        academic_lead: academicLead.trim(),
        school: activeSchool,
        due_date,
        status,
      })
      .eq("id", editingProject.id)

    setSaving(false)

    if (error) {
      setErrorMsg(error.message || "Failed to update project")
      return
    }

    setIsEditOpen(false)
    setEditingProject(null)
    await loadProjects()
  }

  async function deleteProject() {
    if (!editingProject) return
    const ok = confirm("Delete this project? This cannot be undone.")
    if (!ok) return

    setSaving(true)
    setErrorMsg(null)

    const { error } = await supabase
      .from("projects")
      .delete()
      .eq("id", editingProject.id)

    setSaving(false)

    if (error) {
      setErrorMsg(error.message || "Failed to delete project")
      return
    }

    setIsEditOpen(false)
    setEditingProject(null)
    await loadProjects()
  }

  function onDragStart(event) {
    setActiveDragId(event.active?.id ?? null)
  }

  function onDragCancel() {
    setActiveDragId(null)
  }

  async function onDragEnd(event) {
    setActiveDragId(null)

    const { active, over } = event
    if (!active?.id || !over?.id) return

    const project = projectById.get(active.id)
    if (!project) return

    const { month: targetMonth, school: targetSchool } = parseDroppableId(over.id)

    const currentMonth = monthNameFromDate(project.due_date)
    const currentSchool = project.school
    if (targetMonth === currentMonth && targetSchool === currentSchool) return

    const day = dayOfMonth(project.due_date)
    const newDueDate = isoDateForMonth(targetMonth, day)

    const { error } = await supabase
      .from("projects")
      .update({ school: targetSchool, due_date: newDueDate })
      .eq("id", project.id)

    if (error) {
      setErrorMsg(error.message || "Failed to move card")
      return
    }

    await loadProjects()
  }

  const overlayProject = activeDragId ? projectById.get(activeDragId) : null

  return (
    <div className="min-h-screen bg-gray-100/70">
      {/* Top bar */}
      <div className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b border-gray-200">
        <div className="px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Ava's Press Releases</h1>
            <p className="text-sm text-gray-600">
              
            </p>
          </div>

          <div className="flex items-center gap-2">
  <button
    className="h-10 w-10 inline-flex items-center justify-center rounded-xl bg-gray-900 text-white hover:bg-black shadow-sm"
    onClick={openQuickAdd}
    title="Add project"
    aria-label="Add project"
    type="button"
  >
    +
  </button>

  <button
    className="px-3 py-2 text-sm rounded-xl bg-white border border-gray-200 hover:bg-gray-50 shadow-sm text-gray-900"
    onClick={loadProjects}
    type="button"
  >
    Refresh
  </button>
</div>
        </div>
      </div>

      <div className="p-6">
        {loading && <div className="text-sm text-gray-700">Loading projects…</div>}
        {errorMsg && <div className="mb-3 text-sm text-red-600">{errorMsg}</div>}

        <DndContext
          onDragStart={onDragStart}
          onDragCancel={onDragCancel}
          onDragEnd={onDragEnd}
        >
          <div className="overflow-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div
              className="grid"
              style={{
                gridTemplateColumns: `220px repeat(${SCHOOLS.length}, minmax(280px, 1fr))`,
              }}
            >
              {/* Top-left header */}
              <div className="sticky top-[72px] z-20 bg-white/90 backdrop-blur border-b border-gray-200 p-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Month
              </div>

              {/* School headers */}
              {SCHOOLS.map((school) => (
                <div
                  key={school}
                  className="sticky top-[72px] z-20 bg-white/90 backdrop-blur border-b border-l border-gray-200 p-3 text-xs font-semibold text-gray-700 uppercase tracking-wider"
                >
                  {school}
                </div>
              ))}

              {/* Rows */}
              {MONTHS.map((month) => (
                <div key={month} className="contents">
                  {/* Sticky month label */}
                  <div className="sticky left-0 z-10 bg-white border-b border-gray-200 p-3">
                    <div className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      {month}
                    </div>
                  </div>

                  {SCHOOLS.map((school) => {
                    const cellKey = `${month}__${school}`
                    const cellProjects = grouped.get(cellKey) || []
                    const dropId = droppableId(month, school)

                    return (
                      <DroppableCell
                        key={dropId}
                        id={dropId}
                        onClick={() => openAddModal(month, school)}
                      >
                        <div className="flex flex-col gap-2">
                          {cellProjects.length === 0 ? (
                            <div className="text-xs text-gray-400 italic">
                              + Add project
                            </div>
                          ) : (
                            cellProjects.map((p) => (
                              <DraggableCard
                                key={p.id}
                                project={p}
                                onClick={() => openEditModal(p, month, school)}
                                hideWhileDragging
                              />
                            ))
                          )}
                        </div>
                      </DroppableCell>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Trello-like drag overlay */}
          <DragOverlay>
            {overlayProject ? (
              <div className="w-[280px]">
                <div className="rotate-[0.5deg] scale-[1.01]">
                  <DraggableCard
                    project={overlayProject}
                    onClick={() => {}}
                  />
                </div>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Add Modal */}
      {isAddOpen && (
        <ModalShell
          title="Add project"
          subtitle={`${activeMonth} • ${activeSchool}`}
          onClose={() => setIsAddOpen(false)}
        >
          <form onSubmit={createProject} className="flex flex-col gap-3">
            <Input
              label="Project title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. New press release"
            />

            <Input
              label="Academic lead"
              value={academicLead}
              onChange={(e) => setAcademicLead(e.target.value)}
              placeholder="e.g. Prof Jane Smith"
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Day of month"
                value={day}
                onChange={(e) => setDay(e.target.value)}
                placeholder="1–31"
              />

              <Select
                label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="pending">Pending</option>
                <option value="in progress">In progress</option>
                <option value="complete">Complete</option>
                <option value="delayed">Delayed</option>
              </Select>
            </div>

            <button
              disabled={saving}
              className="mt-1 px-3 py-2 text-sm rounded-xl bg-gray-900 text-white hover:bg-black disabled:opacity-60"
            >
              {saving ? "Creating…" : "Create project"}
            </button>
          </form>
        </ModalShell>
      )}

      {/* Edit Modal */}
      {isEditOpen && editingProject && (
        <ModalShell
          title="Edit project"
          subtitle={`${activeMonth} • ${activeSchool}`}
          onClose={() => {
            setIsEditOpen(false)
            setEditingProject(null)
          }}
        >
          <form onSubmit={updateProject} className="flex flex-col gap-3">
            <Input
              label="Project title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <Input
              label="Academic lead"
              value={academicLead}
              onChange={(e) => setAcademicLead(e.target.value)}
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Day of month"
                value={day}
                onChange={(e) => setDay(e.target.value)}
              />

              <Select
                label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="pending">Pending</option>
                <option value="in progress">In progress</option>
                <option value="complete">Complete</option>
                <option value="delayed">Delayed</option>
              </Select>
            </div>

            <div className="flex items-center justify-between gap-3 mt-1">
              <button
                type="button"
                disabled={saving}
                className="px-3 py-2 text-sm rounded-xl border border-red-200 text-red-700 bg-red-50 hover:bg-red-100 disabled:opacity-60"
                onClick={deleteProject}
              >
                Delete
              </button>

              <button
                disabled={saving}
                className="px-3 py-2 text-sm rounded-xl bg-gray-900 text-white hover:bg-black disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  )
}