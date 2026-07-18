import type { Crew, CrewMember, CrewRole, User } from '@/types'
import { generateJoinCode } from '@/lib/password'
import { getAccountByUserId, listUsersByIds, updateStoredUser } from '@/lib/authStore'
import { uid } from '@/lib/utils'

const CREWS_KEY = 'drs_crews_v1'

function loadCrews(): Crew[] {
  try {
    return JSON.parse(localStorage.getItem(CREWS_KEY) || '[]') as Crew[]
  } catch {
    return []
  }
}

function saveCrews(crews: Crew[]) {
  localStorage.setItem(CREWS_KEY, JSON.stringify(crews))
}

export function getCrew(id: string): Crew | undefined {
  return loadCrews().find((c) => c.id === id)
}

export function getCrewByJoinCode(code: string): Crew | undefined {
  const c = code.trim().toUpperCase()
  return loadCrews().find((crew) => crew.joinCode === c)
}

export function listCrewsForUser(userId: string): Crew[] {
  return loadCrews().filter((c) => c.members.some((m) => m.userId === userId && m.status === 'active'))
}

export function createCrew(input: {
  name: string
  company: string
  project?: string
  creator: User
}): Crew {
  const now = new Date().toISOString()
  let joinCode = generateJoinCode()
  const existing = new Set(loadCrews().map((c) => c.joinCode))
  while (existing.has(joinCode)) joinCode = generateJoinCode()

  const member: CrewMember = {
    userId: input.creator.id,
    name: input.creator.name,
    email: input.creator.email,
    role: 'Lead',
    status: 'active',
    joinedAt: now,
  }

  const crew: Crew = {
    id: uid('crew'),
    name: input.name.trim(),
    company: input.company.trim() || input.creator.company,
    project: input.project?.trim() || '',
    joinCode,
    createdBy: input.creator.id,
    members: [member],
    createdAt: now,
    updatedAt: now,
  }

  const crews = loadCrews()
  crews.unshift(crew)
  saveCrews(crews)

  const crewIds = [...new Set([...(input.creator.crewIds || []), crew.id])]
  updateStoredUser(input.creator.id, { crewIds, activeCrewId: crew.id })

  return crew
}

export function joinCrew(
  joinCode: string,
  user: User
): { ok: true; crew: Crew } | { ok: false; error: string } {
  const crews = loadCrews()
  const idx = crews.findIndex((c) => c.joinCode === joinCode.trim().toUpperCase())
  if (idx < 0) return { ok: false, error: 'Invalid crew join code' }
  const crew = crews[idx]!
  if (crew.members.some((m) => m.userId === user.id && m.status === 'active')) {
    updateStoredUser(user.id, {
      crewIds: [...new Set([...(user.crewIds || []), crew.id])],
      activeCrewId: crew.id,
    })
    return { ok: true, crew }
  }

  const now = new Date().toISOString()
  const existing = crew.members.find((m) => m.userId === user.id)
  let members: CrewMember[]
  if (existing) {
    members = crew.members.map((m) =>
      m.userId === user.id
        ? { ...m, status: 'active' as const, name: user.name, email: user.email, joinedAt: now }
        : m
    )
  } else {
    members = [
      ...crew.members,
      {
        userId: user.id,
        name: user.name,
        email: user.email,
        role: 'Member' as CrewRole,
        status: 'active',
        joinedAt: now,
      },
    ]
  }

  const next: Crew = { ...crew, members, updatedAt: now }
  crews[idx] = next
  saveCrews(crews)

  updateStoredUser(user.id, {
    crewIds: [...new Set([...(user.crewIds || []), crew.id])],
    activeCrewId: crew.id,
  })

  return { ok: true, crew: next }
}

export function leaveCrew(crewId: string, userId: string): { ok: true } | { ok: false; error: string } {
  const crews = loadCrews()
  const idx = crews.findIndex((c) => c.id === crewId)
  if (idx < 0) return { ok: false, error: 'Crew not found' }
  const crew = crews[idx]!
  const member = crew.members.find((m) => m.userId === userId)
  if (!member) return { ok: false, error: 'You are not in this crew' }

  const activeLeads = crew.members.filter((m) => m.role === 'Lead' && m.status === 'active')
  if (member.role === 'Lead' && activeLeads.length === 1) {
    const otherActive = crew.members.filter((m) => m.userId !== userId && m.status === 'active')
    if (otherActive.length > 0) {
      return { ok: false, error: 'Promote another member to Lead before leaving' }
    }
  }

  const members = crew.members.map((m) =>
    m.userId === userId ? { ...m, status: 'left' as const } : m
  )
  crews[idx] = { ...crew, members, updatedAt: new Date().toISOString() }
  saveCrews(crews)

  const account = getAccountByUserId(userId)
  if (account) {
    const crewIds = (account.user.crewIds || []).filter((id) => id !== crewId)
    const activeCrewId =
      account.user.activeCrewId === crewId ? crewIds[0] || null : account.user.activeCrewId
    updateStoredUser(userId, { crewIds, activeCrewId })
  }
  return { ok: true }
}

export function setMemberRole(
  crewId: string,
  userId: string,
  role: CrewRole,
  actorId: string
): { ok: true; crew: Crew } | { ok: false; error: string } {
  const crews = loadCrews()
  const idx = crews.findIndex((c) => c.id === crewId)
  if (idx < 0) return { ok: false, error: 'Crew not found' }
  const crew = crews[idx]!
  const actor = crew.members.find((m) => m.userId === actorId && m.status === 'active')
  if (!actor || (actor.role !== 'Lead' && actor.role !== 'Supervisor')) {
    return { ok: false, error: 'Only crew leads can change roles' }
  }
  const members = crew.members.map((m) => (m.userId === userId ? { ...m, role } : m))
  const next = { ...crew, members, updatedAt: new Date().toISOString() }
  crews[idx] = next
  saveCrews(crews)
  return { ok: true, crew: next }
}

export function regenerateJoinCode(
  crewId: string,
  actorId: string
): { ok: true; crew: Crew } | { ok: false; error: string } {
  const crews = loadCrews()
  const idx = crews.findIndex((c) => c.id === crewId)
  if (idx < 0) return { ok: false, error: 'Crew not found' }
  const crew = crews[idx]!
  const actor = crew.members.find((m) => m.userId === actorId && m.status === 'active')
  if (!actor || actor.role !== 'Lead') return { ok: false, error: 'Only the crew lead can refresh the code' }
  let joinCode = generateJoinCode()
  const existing = new Set(loadCrews().map((c) => c.joinCode))
  while (existing.has(joinCode)) joinCode = generateJoinCode()
  const next = { ...crew, joinCode, updatedAt: new Date().toISOString() }
  crews[idx] = next
  saveCrews(crews)
  return { ok: true, crew: next }
}

export function getActiveMembers(crew: Crew): CrewMember[] {
  return crew.members.filter((m) => m.status === 'active')
}

export function resolveMemberUsers(crew: Crew): User[] {
  return listUsersByIds(getActiveMembers(crew).map((m) => m.userId))
}
