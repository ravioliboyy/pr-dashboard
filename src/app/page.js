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
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

function monthNameFromDate(due_date) {
  if (!due_date) return "January"
  const d = new Date(due_date)
  if (Number.isNaN(d.getTime())) return "January"
  return d.toLocaleString("en-GB", { month: "long" })
}

function dayOfMonth(due_date) {
  if (!due_date) return 1
  const d = new Date(due_date)
  if (Number.isNaN(d.getTime())) return 1
  return d.getDate()
}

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
  const safeMonthIndex = monthIndex >= 0 ? monthIndex : 0
  const dayNum = Number(day) || 1
  const d = new Date(Date.UTC(year, safeMonthIndex, dayNum))
  const yyyy = d.getUTCFullYear()
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0")
  const dd = String(d.getUTCDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

function droppableId(month, school) {
  return `cell__${month}__${school}`
}

function parseDroppableId(id) {
  const parts = String(id).split("__")
  return { month: parts[1], school: parts.slice(2).join("__") }
}

function fileEmoji(fileName = "") {
  const lower = fileName.toLowerCase()
  if (/\.(png|jpg|jpeg|gif|webp|svg)$/i.test(lower)) return "🖼️"
  if (/\.pdf$/i.test(lower)) return "📄"
  if (/\.(doc|docx)$/i.test(lower)) return "📝"
  return "📎"
}

function DraggableCard({ project, onClick, hideWhileDragging = false }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: project.id,
  })

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined

  const statusText = (project.status || "pending").toLowerCase()
  const attachmentCount = project.attachments?.length || 0

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={[
        "relative bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm",
        "shadow-sm hover:shadow-md hover:-translate-y-[1px] transition",
        "cursor-grab active:cursor-grabbing",
        "text-gray-900",
        hideWhileDragging && isDragging ? "opacity-0" : isDragging ? "opacity-60" : "",
        statusClass(project.status),
      ].join(" ")}
      title="Drag to move"
    >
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
        className="absolute top-2 right-2 h-6 w-6 inline-flex items-center justify-center rounded-md border border-gray-200 bg-white text-gray-600 hover:text-gray-900 hover:bg-gray-50"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-3.5 w-3.5 rotate-180"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
        </svg>
      </button>

      <div className="flex items-center justify-between gap-2 mb-1 pr-7">
        {dayOfMonth(project.due_date) !== 1 ? (
          <div className="text-[11px] font-semibold text-gray-400 tracking-wide">
            {dayOfMonth(project.due_date)}
          </div>
        ) : (
          <div />
        )}

        <div className={`text-[10px] px-1.5 py-0.5 rounded-full ${statusPill(statusText)}`}>
          {statusText}
        </div>
      </div>

      <div className="font-semibold text-[13px] text-gray-900 leading-snug">
        {project.title}
      </div>

      <div className="text-[11px] text-gray-500 mt-1">
        {project.academic_lead}
      </div>

      {project.notes && (
        <div className="text-[11px] text-gray-600 mt-2 whitespace-pre-wrap leading-relaxed">
          {project.notes}
        </div>
      )}

      {attachmentCount > 0 && (
        <div className="mt-2 text-[11px] text-gray-600 font-medium">
          📎 {attachmentCount}
        </div>
      )}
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
        "border-l border-b border-gray-200 align-top",
        "p-3 min-h-[120px]",
        "bg-gray-50/50",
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
      <div className="w-full max-w-lg rounded-2xl bg-white border border-gray-200 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 p-4 border-b border-gray-200 sticky top-0 bg-white">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
            {subtitle && <p className="text-sm text-gray-600">{subtitle}</p>}
          </div>
          <button
            className="text-sm px-2 py-1 rounded-md hover:bg-gray-100 text-gray-700"
            onClick={onClose}
            type="button"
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

function Textarea({ label, value, onChange, placeholder }) {
  return (
    <label className="text-sm">
      <div className="mb-1 font-medium text-gray-800">{label}</div>
      <textarea
        className="w-full border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-200 min-h-[100px]"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
    </label>
  )
}

export default function Home() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)

  const [activeDragId, setActiveDragId] = useState(null)

  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [activeMonth, setActiveMonth] = useState("January")
  const [activeSchool, setActiveSchool] = useState("Other")
  const [editingProject, setEditingProject] = useState(null)

  const [title, setTitle] = useState("")
  const [academicLead, setAcademicLead] = useState("")
  const [day, setDay] = useState("1")
  const [status, setStatus] = useState("pending")
  const [notes, setNotes] = useState("")
  const [saving, setSaving] = useState(false)

  const [files, setFiles] = useState([])
  const [showAll, setShowAll] = useState(false)

  function resetForm() {
    setTitle("")
    setAcademicLead("")
    setDay("1")
    setStatus("pending")
    setNotes("")
    setFiles([])
  }

  function openQuickAdd() {
    const currentMonth = new Date().toLocaleString("en-GB", { month: "long" })
    const month = MONTHS.includes(currentMonth) ? currentMonth : "January"
    openAddModal(month, "Other")
  }

  async function loadProjects() {
    setLoading(true)
    setErrorMsg(null)

    const { data: projectRows, error: projectError } = await supabase
      .from("projects")
      .select("*")
      .order("due_date", { ascending: true })

    if (projectError) {
      setErrorMsg(projectError.message || "Unknown error")
      setProjects([])
      setLoading(false)
      return
    }

    const projectIds = (projectRows || []).map((p) => p.id)
    let attachmentRows = []

    if (projectIds.length > 0) {
      const { data, error: attachmentError } = await supabase
        .from("attachments")
        .select("*")
        .in("project_id", projectIds)
        .order("created_at", { ascending: true })

      if (attachmentError) {
        setErrorMsg(attachmentError.message || "Failed to load attachments")
      } else {
        attachmentRows = data || []
      }
    }

    const attachmentsByProject = new Map()

    for (const attachment of attachmentRows) {
      if (!attachmentsByProject.has(attachment.project_id)) {
        attachmentsByProject.set(attachment.project_id, [])
      }
      attachmentsByProject.get(attachment.project_id).push(attachment)
    }

    const merged = (projectRows || []).map((project) => ({
      ...project,
      attachments: attachmentsByProject.get(project.id) || [],
    }))

    setProjects(merged)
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
      const school = p.school || "Other"
      const key = `${month}__${school}`

      if (!map.has(key)) map.set(key, [])
      map.get(key).push(p)
    }

    for (const [key, arr] of map.entries()) {
      arr.sort((a, b) => dayOfMonth(a.due_date) - dayOfMonth(b.due_date))
      map.set(key, arr)
    }

    return map
  }, [projects])

  const visibleMonths = useMemo(() => {
    if (showAll) return MONTHS
    const monthsWithProjects = new Set(projects.map((p) => monthNameFromDate(p.due_date)))
    return MONTHS.filter((month) => monthsWithProjects.has(month))
  }, [projects, showAll])

  const visibleSchools = useMemo(() => {
    if (showAll) return SCHOOLS
    const schoolsWithProjects = new Set(projects.map((p) => p.school || "Other"))
    return SCHOOLS.filter((school) => schoolsWithProjects.has(school))
  }, [projects, showAll])

  function openAddModal(month, school) {
    setActiveMonth(month || "January")
    setActiveSchool(school || "Other")
    setEditingProject(null)
    resetForm()
    setIsAddOpen(true)
  }

  function openEditModal(project, month, school) {
    setEditingProject(project)
    setActiveMonth(monthNameFromDate(project.due_date) || month || "January")
    setActiveSchool(project.school || school || "Other")
    setTitle(project.title || "")
    setAcademicLead(project.academic_lead || "")
    setDay(String(dayOfMonth(project.due_date)))
    setStatus((project.status || "pending").toLowerCase())
    setNotes(project.notes || "")
    setFiles([])
    setIsEditOpen(true)
  }

  function validateForm() {
    if (!title.trim()) {
      alert("Please enter a project title.")
      return null
    }

    if (!activeMonth || !MONTHS.includes(activeMonth)) {
      alert("Please choose a month.")
      return null
    }

    if (!activeSchool || !SCHOOLS.includes(activeSchool)) {
      alert("Please choose a school.")
      return null
    }

    if (!day || !day.trim()) {
      return 1
    }

    const dayNum = Number(day)
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 31) {
      alert("Day must be a number between 1 and 31.")
      return null
    }

    return dayNum
  }

  async function uploadAttachments(projectId, selectedFiles) {
    const createdAttachments = []

    for (const file of selectedFiles) {
      const safeName = file.name.replace(/\s+/g, "-")
      const filePath = `${projectId}/${Date.now()}-${safeName}`

      const { error: uploadError } = await supabase.storage
        .from("attachments")
        .upload(filePath, file)

      if (uploadError) {
        throw new Error(`Upload failed for ${file.name}: ${uploadError.message}`)
      }

      const { data: publicUrlData } = supabase.storage
        .from("attachments")
        .getPublicUrl(filePath)

      const { data: insertedRow, error: insertError } = await supabase
        .from("attachments")
        .insert({
          project_id: projectId,
          file_name: file.name,
          file_url: publicUrlData.publicUrl,
          storage_path: filePath,
        })
        .select()
        .single()

      if (insertError) {
        throw new Error(`Database save failed for ${file.name}: ${insertError.message}`)
      }

      createdAttachments.push(insertedRow)
    }

    return createdAttachments
  }

  async function createProject(e) {
    e.preventDefault()
    if (!activeMonth || !activeSchool) return

    const dayNum = validateForm()
    if (!dayNum) return

    setSaving(true)
    setErrorMsg(null)

    try {
      const due_date = isoDateForMonth(activeMonth, dayNum)

      const { data: newProject, error } = await supabase
        .from("projects")
        .insert({
          title: title.trim(),
          academic_lead: academicLead.trim(),
          school: activeSchool,
          due_date,
          status,
          notes: notes.trim(),
        })
        .select()
        .single()

      if (error) throw error

      let newAttachments = []

      if (files.length > 0) {
        newAttachments = await uploadAttachments(newProject.id, files)
      }

      const mergedProject = {
        ...newProject,
        attachments: newAttachments,
      }

      setProjects((prev) => [...prev, mergedProject])
      setIsAddOpen(false)
      resetForm()
      await loadProjects()
    } catch (err) {
      setErrorMsg(err.message || "Failed to create project")
    } finally {
      setSaving(false)
    }
  }

  async function updateProject(e) {
    e.preventDefault()
    if (!editingProject) return

    const dayNum = validateForm()
    if (!dayNum) return

    setSaving(true)
    setErrorMsg(null)

    try {
      const due_date = isoDateForMonth(activeMonth, dayNum)

      const { data: updatedProject, error } = await supabase
        .from("projects")
        .update({
          title: title.trim(),
          academic_lead: academicLead.trim(),
          school: activeSchool,
          due_date,
          status,
          notes: notes.trim(),
        })
        .eq("id", editingProject.id)
        .select()
        .single()

      if (error) throw error

      let addedAttachments = []

      if (files.length > 0) {
        addedAttachments = await uploadAttachments(editingProject.id, files)
      }

      setEditingProject((prev) => ({
        ...updatedProject,
        attachments: [...(prev?.attachments || []), ...addedAttachments],
      }))

      setIsEditOpen(false)
      setEditingProject(null)
      resetForm()
      await loadProjects()
    } catch (err) {
      setErrorMsg(err.message || "Failed to update project")
    } finally {
      setSaving(false)
    }
  }

  async function deleteProject() {
    if (!editingProject) return
    const ok = confirm("Delete this project? This cannot be undone.")
    if (!ok) return

    setSaving(true)
    setErrorMsg(null)

    try {
      if (editingProject.attachments?.length) {
        const paths = editingProject.attachments
          .map((a) => a.storage_path)
          .filter(Boolean)

        if (paths.length > 0) {
          const { error: storageRemoveError } = await supabase.storage
            .from("attachments")
            .remove(paths)

          if (storageRemoveError) throw storageRemoveError
        }
      }

      const { error } = await supabase
        .from("projects")
        .delete()
        .eq("id", editingProject.id)

      if (error) throw error

      setIsEditOpen(false)
      setEditingProject(null)
      resetForm()
      await loadProjects()
    } catch (err) {
      setErrorMsg(err.message || "Failed to delete project")
    } finally {
      setSaving(false)
    }
  }

  async function deleteAttachment(attachmentId, storagePath) {
    if (!editingProject) return

    const ok = confirm("Delete this attachment?")
    if (!ok) return

    setSaving(true)
    setErrorMsg(null)

    try {
      if (storagePath) {
        const { error: storageError } = await supabase.storage
          .from("attachments")
          .remove([storagePath])

        if (storageError) throw storageError
      }

      const { error: dbError } = await supabase
        .from("attachments")
        .delete()
        .eq("id", attachmentId)

      if (dbError) throw dbError

      await loadProjects()

      const { data: refreshedProject, error: refreshedError } = await supabase
        .from("projects")
        .select("*")
        .eq("id", editingProject.id)
        .single()

      if (!refreshedError && refreshedProject) {
        const { data: refreshedAttachments } = await supabase
          .from("attachments")
          .select("*")
          .eq("project_id", editingProject.id)
          .order("created_at", { ascending: true })

        setEditingProject({
          ...refreshedProject,
          attachments: refreshedAttachments || [],
        })
      }
    } catch (err) {
      setErrorMsg(err.message || "Failed to delete attachment")
    } finally {
      setSaving(false)
    }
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
    const currentSchool = project.school || "Other"

    if (targetMonth === currentMonth && targetSchool === currentSchool) return

    const currentDay = dayOfMonth(project.due_date)
    const newDueDate = isoDateForMonth(targetMonth, currentDay)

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
  const hasProjects = projects.length > 0

  return (
    <div className="min-h-screen bg-gray-100/70">
      <div className="border-b border-gray-200 bg-white">
        <div className="px-5 py-3 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">Ava&apos;s Press Releases</h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              className="px-3 py-2 text-sm rounded-xl bg-white border border-gray-200 hover:bg-gray-50 shadow-sm text-gray-900"
              onClick={() => setShowAll((prev) => !prev)}
              type="button"
            >
              {showAll ? "Hide empty" : "Show all"}
            </button>

            <button
              className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-gray-900 text-white hover:bg-black shadow-sm text-lg leading-none"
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

      <div className="p-5">
        {loading && <div className="text-sm text-gray-700">Loading projects…</div>}
        {errorMsg && <div className="mb-3 text-sm text-red-600">{errorMsg}</div>}

        {!loading && !hasProjects ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center shadow-sm">
            <div className="text-lg font-semibold text-gray-900">No projects yet</div>
            <div className="mt-2 text-sm text-gray-600">
              Empty month rows and school columns stay hidden until they contain a card.
            </div>
            <button
              type="button"
              onClick={openQuickAdd}
              className="mt-4 px-4 py-2 rounded-xl bg-gray-900 text-white hover:bg-black"
            >
              Add first project
            </button>
          </div>
        ) : (
          <DndContext
            onDragStart={onDragStart}
            onDragCancel={onDragCancel}
            onDragEnd={onDragEnd}
          >
            <div className="overflow-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
              <div
                className="grid"
                style={{
                  gridTemplateColumns: `180px repeat(${visibleSchools.length}, minmax(240px, 1fr))`,
                  gridAutoRows: "minmax(120px, auto)",
                }}
              >
                <div
                  className="bg-gray-50 border-b border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap overflow-hidden text-ellipsis"
                  title="Month"
                >
                  Month
                </div>

                {visibleSchools.map((school) => (
                  <div
                    key={school}
                    title={school}
                    className="bg-gray-50 border-b border-l border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap overflow-hidden text-ellipsis"
                  >
                    {school}
                  </div>
                ))}

                {visibleMonths.map((month) => (
                  <div key={month} className="contents">
                    <div className="bg-white border-b border-gray-200 px-3 py-2">
                      <div className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        {month}
                      </div>
                    </div>

                    {visibleSchools.map((school) => {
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
                              <div className="text-[11px] text-gray-400 italic">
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

            <DragOverlay>
              {overlayProject ? (
                <div className="w-[240px]">
                  <div className="rotate-[0.5deg] scale-[1.01]">
                    <DraggableCard project={overlayProject} onClick={() => {}} />
                  </div>
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        )}
      </div>

      {isAddOpen && (
        <ModalShell
          title="Add project"
          subtitle={`${activeMonth} • ${activeSchool}`}
          onClose={() => {
            setIsAddOpen(false)
            resetForm()
          }}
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Select
                label="Month"
                value={activeMonth}
                onChange={(e) => setActiveMonth(e.target.value)}
              >
                {MONTHS.map((month) => (
                  <option key={month} value={month}>
                    {month}
                  </option>
                ))}
              </Select>

              <Select
                label="School"
                value={activeSchool}
                onChange={(e) => setActiveSchool(e.target.value)}
              >
                {SCHOOLS.map((school) => (
                  <option key={school} value={school}>
                    {school}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                label="Day of month"
                value={day}
                onChange={(e) => setDay(e.target.value)}
                placeholder="Optional"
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

            <Textarea
              label="Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any notes here"
            />

            <label className="text-sm">
              <div className="mb-1 font-medium text-gray-800">Attachments</div>
              <input
                type="file"
                multiple
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-900"
              />
            </label>

            {files.length > 0 && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                <div className="text-xs font-medium text-gray-700 mb-2">Files to upload</div>
                <div className="space-y-1">
                  {files.map((file, index) => (
                    <div key={`${file.name}-${index}`} className="text-xs text-gray-600">
                      {fileEmoji(file.name)} {file.name}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              disabled={saving}
              className="mt-1 px-3 py-2 text-sm rounded-xl bg-gray-900 text-white hover:bg-black disabled:opacity-60"
            >
              {saving ? "Creating…" : "Create project"}
            </button>
          </form>
        </ModalShell>
      )}

      {isEditOpen && editingProject && (
        <ModalShell
          title="Edit project"
          subtitle={`${activeMonth} • ${activeSchool}`}
          onClose={() => {
            setIsEditOpen(false)
            setEditingProject(null)
            resetForm()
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Select
                label="Month"
                value={activeMonth}
                onChange={(e) => setActiveMonth(e.target.value)}
              >
                {MONTHS.map((month) => (
                  <option key={month} value={month}>
                    {month}
                  </option>
                ))}
              </Select>

              <Select
                label="School"
                value={activeSchool}
                onChange={(e) => setActiveSchool(e.target.value)}
              >
                {SCHOOLS.map((school) => (
                  <option key={school} value={school}>
                    {school}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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

            <Textarea
              label="Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any notes here"
            />

            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <div className="text-sm font-medium text-gray-800 mb-2">Current attachments</div>

              {editingProject.attachments?.length ? (
                <div className="space-y-2">
                  {editingProject.attachments.map((attachment) => (
                    <div
                      key={attachment.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2"
                    >
                      <a
                        href={attachment.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="min-w-0 flex-1 truncate text-sm text-blue-700 hover:underline"
                      >
                        {fileEmoji(attachment.file_name)} {attachment.file_name}
                      </a>

                      <button
                        type="button"
                        onClick={() => deleteAttachment(attachment.id, attachment.storage_path)}
                        className="text-xs rounded-md border border-red-200 bg-red-50 px-2 py-1 text-red-700 hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-gray-500">No attachments yet.</div>
              )}
            </div>

            <label className="text-sm">
              <div className="mb-1 font-medium text-gray-800">Add more attachments</div>
              <input
                type="file"
                multiple
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-900"
              />
            </label>

            {files.length > 0 && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                <div className="text-xs font-medium text-gray-700 mb-2">New files to upload</div>
                <div className="space-y-1">
                  {files.map((file, index) => (
                    <div key={`${file.name}-${index}`} className="text-xs text-gray-600">
                      {fileEmoji(file.name)} {file.name}
                    </div>
                  ))}
                </div>
              </div>
            )}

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