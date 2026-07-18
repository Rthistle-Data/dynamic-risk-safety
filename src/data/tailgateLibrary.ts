/**
 * DRS Tailgate Topic Library — Table of Contents (v4.3)
 * Primary open format is PDF (browser-readable). DOCX kept as optional download.
 */

export interface TailgateTopic {
  id: string
  code: string
  title: string
  section: string
  sectionNumber: number
  /** Primary readable file (PDF) */
  fileName: string
  /** Optional Word original */
  docxFileName?: string
  /** Public URL path for open (PDF) */
  href: string
  /** Optional Word download path */
  docxHref?: string
  summary: string
  deliveryMinutes: number
}

export interface ResourceLink {
  id: string
  name: string
  region: string
  bestFor: string
  href: string
  note?: string
}

export const TAILGATE_SECTIONS = [
  { number: 1, title: 'Fatal Exposure' },
  { number: 2, title: 'Sources of Energy' },
  { number: 3, title: 'Human Performance' },
  { number: 4, title: 'Risk Tolerance' },
  { number: 5, title: 'Effectiveness of Controls' },
  { number: 6, title: 'Operational Planning' },
  { number: 7, title: 'Team Culture' },
] as const

/** Original Word filenames (used to derive PDF names) */
const topics: Omit<TailgateTopic, 'href' | 'fileName' | 'docxHref'>[] = [
  // Section 1 — Fatal Exposure
  { id: 'tt-001', code: 'TT-001', title: 'The Two-Second Job', section: 'Fatal Exposure', sectionNumber: 1, docxFileName: 'DRS_TT-001_Two_Second_Job_v1.docx', summary: 'Tasks that feel too short to plan still need a pause for hazard recognition.', deliveryMinutes: 6 },
  { id: 'tt-002', code: 'TT-002', title: 'The Invisible Safety Net', section: 'Fatal Exposure', sectionNumber: 1, docxFileName: 'DRS_TT-002_Invisible_Safety_Net_v1_4.docx', summary: 'Systems you cannot see (permits, isolation, monitoring) are what keep people alive.', deliveryMinutes: 6 },
  { id: 'tt-003', code: 'TT-003', title: 'Crew Interface Points', section: 'Fatal Exposure', sectionNumber: 1, docxFileName: 'DRS_TT-003_Crew_Interface_Points_v1_3.docx', summary: 'Where crews hand off work is where assumptions and fatal exposures hide.', deliveryMinutes: 6 },
  { id: 'tt-004', code: 'TT-004', title: 'In the Path', section: 'Fatal Exposure', sectionNumber: 1, docxFileName: 'DRS_TT-004_In_the_Path_v1_2.docx', summary: 'Line-of-fire: body placement relative to stored energy and moving loads.', deliveryMinutes: 6 },
  { id: 'tt-005', code: 'TT-005', title: 'The Kill Radius', section: 'Fatal Exposure', sectionNumber: 1, docxFileName: 'DRS_TT-005_Kill_Radius_v1_2.docx', summary: 'Safe distance is calculated from today’s energy — not copied from last week.', deliveryMinutes: 6 },
  { id: 'tt-006', code: 'TT-006', title: 'Point of No Escape', section: 'Fatal Exposure', sectionNumber: 1, docxFileName: 'DRS_TT-006_Point_of_No_Escape_v1_1.docx', summary: 'Trapped between equipment, trench walls, or pinch points with no egress.', deliveryMinutes: 6 },
  // Section 2 — Sources of Energy
  { id: 'tt-007', code: 'TT-007', title: 'Stored Energy and Rebound', section: 'Sources of Energy', sectionNumber: 2, docxFileName: 'DRS_TT-007_Stored_Energy_Rebound_v1_1.docx', summary: 'Pressure, tension, and spring energy return when controls are incomplete.', deliveryMinutes: 6 },
  { id: 'tt-008', code: 'TT-008', title: 'Thermal and Chemical Release', section: 'Sources of Energy', sectionNumber: 2, docxFileName: 'DRS_TT-008_Thermal_Chemical_Release_v1_1.docx', summary: 'Heat, cold, and chemical release paths that exceed PPE assumptions.', deliveryMinutes: 6 },
  { id: 'tt-009', code: 'TT-009', title: 'Stopped Is Not Secured', section: 'Sources of Energy', sectionNumber: 2, docxFileName: 'DRS_TT-009_Stopped_Not_Secured_v1.docx', summary: 'Equipment that is off still needs isolation, chocking, and verification.', deliveryMinutes: 6 },
  { id: 'tt-010', code: 'TT-010', title: 'Gravity Never Sleeps', section: 'Sources of Energy', sectionNumber: 2, docxFileName: 'DRS_TT-010_Gravity_Never_Sleeps_v1_10.docx', summary: 'Falls, dropped objects, and unsecured loads under gravity hazards.', deliveryMinutes: 6 },
  { id: 'tt-011', code: 'TT-011', title: 'The New Arrival', section: 'Sources of Energy', sectionNumber: 2, docxFileName: 'DRS_TT-011_New_Arrival_v1_1.docx', summary: 'New equipment, people, or materials change the energy map on site.', deliveryMinutes: 6 },
  { id: 'tt-012', code: 'TT-012', title: 'Wrong Spot Right Time', section: 'Sources of Energy', sectionNumber: 2, docxFileName: 'DRS_TT-012_Wrong_Spot_Right_Time_v1_3.docx', summary: 'Being in the right place for the task but the wrong place for the energy.', deliveryMinutes: 6 },
  // Section 3 — Human Performance
  { id: 'tt-013', code: 'TT-013', title: 'The Autopilot Trap', section: 'Human Performance', sectionNumber: 3, docxFileName: 'DRS_TT-013_Autopilot_Trap_v1_4.docx', summary: 'Routine work lowers attention exactly when conditions have drifted.', deliveryMinutes: 6 },
  { id: 'tt-014', code: 'TT-014', title: 'Head Full, Hands Busy', section: 'Human Performance', sectionNumber: 3, docxFileName: 'DRS_TT-014_Head_Full_Hands_Busy_v1_1.docx', summary: 'Cognitive overload during multi-task operations and radio traffic.', deliveryMinutes: 6 },
  { id: 'tt-015', code: 'TT-015', title: 'The Ghost Reward', section: 'Human Performance', sectionNumber: 3, docxFileName: 'DRS_TT-015_Ghost_Reward_v1_1.docx', summary: 'Short-cuts that were rewarded yesterday become tomorrow’s incident.', deliveryMinutes: 6 },
  { id: 'tt-016', code: 'TT-016', title: 'Day Two vs Day Twenty-Two', section: 'Human Performance', sectionNumber: 3, docxFileName: 'DRS_TT-016_Day_Two_vs_Day_TwentyTwo_v1_2.docx', summary: 'Familiarity decay: vigilance drops as the same task is repeated.', deliveryMinutes: 6 },
  { id: 'tt-017', code: 'TT-017', title: 'Change Blindness', section: 'Human Performance', sectionNumber: 3, docxFileName: 'DRS_TT-017_Change_Blindness_v1_2.docx', summary: 'Slow condition changes that crews fail to notice until failure.', deliveryMinutes: 6 },
  { id: 'tt-018', code: 'TT-018', title: 'Task Fixation', section: 'Human Performance', sectionNumber: 3, docxFileName: 'DRS_TT-018_Task_Fixation_v1_2.docx', summary: 'Tunnel vision on the task while surrounding hazards evolve.', deliveryMinutes: 6 },
  // Section 4 — Risk Tolerance
  { id: 'tt-019', code: 'TT-019', title: 'It Has Never Happened to Me', section: 'Risk Tolerance', sectionNumber: 4, docxFileName: 'DRS_TT-019_It_Has_Never_Happened_v1_1.docx', summary: 'Personal experience bias that underestimates low-frequency high-severity events.', deliveryMinutes: 6 },
  { id: 'tt-020', code: 'TT-020', title: 'The Illusion of Control', section: 'Risk Tolerance', sectionNumber: 4, docxFileName: 'DRS_TT-020_Illusion_of_Control_v1.docx', summary: 'Believing skill cancels the need for hard barriers.', deliveryMinutes: 6 },
  { id: 'tt-021', code: 'TT-021', title: 'The Corporate Memory Gap', section: 'Risk Tolerance', sectionNumber: 4, docxFileName: 'DRS_TT-021_Corporate_Memory_Gap_v1_3.docx', summary: 'Lessons lost when crews and supervisors turn over.', deliveryMinutes: 6 },
  { id: 'tt-022', code: 'TT-022', title: 'The Last Safe Moment', section: 'Risk Tolerance', sectionNumber: 4, docxFileName: 'DRS_TT-022_Last_Safe_Moment_v1_1.docx', summary: 'The final decision window before a high-potential event becomes inevitable.', deliveryMinutes: 6 },
  { id: 'tt-023', code: 'TT-023', title: 'Success Bias', section: 'Risk Tolerance', sectionNumber: 4, docxFileName: 'DRS_TT-023_Success_Bias_v1_1.docx', summary: 'Past success without incidents is not proof of control effectiveness.', deliveryMinutes: 6 },
  { id: 'tt-024', code: 'TT-024', title: 'It Has Never Failed on Me', section: 'Risk Tolerance', sectionNumber: 4, docxFileName: 'DRS_TT-024_Never_Failed_on_Me_v1.docx', summary: 'Tool and equipment overconfidence without inspection discipline.', deliveryMinutes: 6 },
  { id: 'tt-025', code: 'TT-025', title: 'How Bad Could It Be', section: 'Risk Tolerance', sectionNumber: 4, docxFileName: 'DRS_TT-025_How_Bad_Could_It_Be_v1.docx', summary: 'Underestimating consequence severity of “small” deviations.', deliveryMinutes: 6 },
  { id: 'tt-026', code: 'TT-026', title: 'The Cost of Walking Past', section: 'Risk Tolerance', sectionNumber: 4, docxFileName: 'DRS_TT-026_Cost_of_Walking_Past_v1.docx', summary: 'Normalized deviation: leaving hazards for “someone else.”', deliveryMinutes: 6 },
  // Section 5 — Effectiveness of Controls
  { id: 'tt-027', code: 'TT-027', title: 'Paper Barriers vs Hard Iron', section: 'Effectiveness of Controls', sectionNumber: 5, docxFileName: 'DRS_TT-027_Paper_Barriers_Hard_Iron_v1_1.docx', summary: 'Administrative controls are weaker than physical isolation and engineering.', deliveryMinutes: 6 },
  { id: 'tt-028', code: 'TT-028', title: 'Condition Drift', section: 'Effectiveness of Controls', sectionNumber: 5, docxFileName: 'DRS_TT-028_Condition_Drift_v1.docx', summary: 'Controls erode over the shift without re-verification.', deliveryMinutes: 6 },
  { id: 'tt-029', code: 'TT-029', title: 'The Margin for Error', section: 'Effectiveness of Controls', sectionNumber: 5, docxFileName: 'DRS_TT-029_Margin_for_Error_v1_2.docx', summary: 'Leaving buffer in plans so one mistake does not become a fatality.', deliveryMinutes: 6 },
  { id: 'tt-030', code: 'TT-030', title: 'Ticking the Box', section: 'Effectiveness of Controls', sectionNumber: 5, docxFileName: 'DRS_TT-030_Ticking_the_Box_v1_1.docx', summary: 'Compliance theater vs actual verification of barriers.', deliveryMinutes: 6 },
  { id: 'tt-031', code: 'TT-031', title: 'Probability Is Certain', section: 'Effectiveness of Controls', sectionNumber: 5, docxFileName: 'DRS_TT-031_Probability_Is_Certain_v1_2.docx', summary: 'Rare events are certain given enough exposure hours.', deliveryMinutes: 6 },
  { id: 'tt-032', code: 'TT-032', title: 'Recovery Capacity', section: 'Effectiveness of Controls', sectionNumber: 5, docxFileName: 'DRS_TT-032_Recovery_Capacity_v1_3.docx', summary: 'Can the crew recover if the primary control fails?', deliveryMinutes: 6 },
  // Section 6 — Operational Planning
  { id: 'tt-033', code: 'TT-033', title: 'Situational Triggers', section: 'Operational Planning', sectionNumber: 6, docxFileName: 'DRS_TT-033_Situational_Triggers_v1_1.docx', summary: 'Weather, night work, and schedule pressure as stop-work triggers.', deliveryMinutes: 6 },
  { id: 'tt-034', code: 'TT-034', title: 'The Cost of Rushing', section: 'Operational Planning', sectionNumber: 6, docxFileName: 'DRS_TT-034_Cost_of_Rushing_v1_3.docx', summary: 'Production pressure trade-offs that strip barriers.', deliveryMinutes: 6 },
  { id: 'tt-035', code: 'TT-035', title: 'Make It Forgettable', section: 'Operational Planning', sectionNumber: 6, docxFileName: 'DRS_TT-035_Make_It_Forgettable_v1.docx', summary: 'Design tasks so critical steps cannot be skipped under stress.', deliveryMinutes: 6 },
  { id: 'tt-036', code: 'TT-036', title: 'Close Enough', section: 'Operational Planning', sectionNumber: 6, docxFileName: 'DRS_TT-036_Close_Enough_v1_2.docx', summary: 'Approximate compliance that leaves residual lethal risk.', deliveryMinutes: 6 },
  { id: 'tt-037', code: 'TT-037', title: 'The Living Assessment', section: 'Operational Planning', sectionNumber: 6, docxFileName: 'DRS_TT-037_Living_Assessment_v1_2.docx', summary: 'FLHA/JSA as living documents updated when conditions change.', deliveryMinutes: 6 },
  { id: 'tt-038', code: 'TT-038', title: 'Critical Path = Critical Safety', section: 'Operational Planning', sectionNumber: 6, docxFileName: 'DRS_TT-038_Critical_Path_Critical_Safety_v1_2.docx', summary: 'Highest schedule pressure tasks often carry the highest life risk.', deliveryMinutes: 6 },
  // Section 7 — Team Culture
  { id: 'tt-039', code: 'TT-039', title: "The Mentor's Shadow", section: 'Team Culture', sectionNumber: 7, docxFileName: 'DRS_TT-039_Mentors_Shadow_v1_2.docx', summary: 'New workers copy shortcuts from experienced mentors.', deliveryMinutes: 6 },
  { id: 'tt-040', code: 'TT-040', title: 'How Did We Get Lost?', section: 'Team Culture', sectionNumber: 7, docxFileName: 'DRS_TT-040_How_Did_We_Get_Lost_v1_2.docx', summary: 'Gradual normalization of deviance across a crew.', deliveryMinutes: 6 },
  { id: 'tt-041', code: 'TT-041', title: 'The Authority Filter', section: 'Team Culture', sectionNumber: 7, docxFileName: 'DRS_TT-041_Authority_Filter_v1_1.docx', summary: 'Workers filter concerns before speaking up to supervisors.', deliveryMinutes: 6 },
  { id: 'tt-042', code: 'TT-042', title: 'The Silent Expert', section: 'Team Culture', sectionNumber: 7, docxFileName: 'DRS_TT-042_Silent_Expert_v1_2.docx', summary: 'People who know the hazard but do not speak — why and how to fix it.', deliveryMinutes: 6 },
  { id: 'tt-043', code: 'TT-043', title: 'Borrowed Courage', section: 'Team Culture', sectionNumber: 7, docxFileName: 'DRS_TT-043_Borrowed_Courage_v1.docx', summary: 'Using peer support to stop work when alone feels hard.', deliveryMinutes: 6 },
  { id: 'tt-044', code: 'TT-044', title: 'Social Proof', section: 'Team Culture', sectionNumber: 7, docxFileName: 'DRS_TT-044_Social_Proof_v1.docx', summary: 'If everyone else skips the control, it feels “safe enough.”', deliveryMinutes: 6 },
  { id: 'tt-045', code: 'TT-045', title: 'The Unknown Unknown', section: 'Team Culture', sectionNumber: 7, docxFileName: 'DRS_TT-045_Unknown_Unknown_v1_2.docx', summary: 'Asking better questions when knowledge gaps are invisible.', deliveryMinutes: 6 },
  { id: 'tt-046', code: 'TT-046', title: 'The Control Nobody Checks', section: 'Team Culture', sectionNumber: 7, docxFileName: 'DRS_TT-046_Control_Nobody_Checks_v1.docx', summary: 'Critical barriers that exist only on paper until verified in the field.', deliveryMinutes: 6 },
]

function toPdfName(docxName: string) {
  return docxName.replace(/\.docx?$/i, '.pdf')
}

export const TAILGATE_TOPICS: TailgateTopic[] = topics.map((t) => {
  const docx = t.docxFileName || ''
  const pdf = toPdfName(docx)
  return {
    ...t,
    fileName: pdf,
    docxFileName: docx,
    href: `/library/tailgates/${encodeURIComponent(pdf)}`,
    docxHref: `/library/tailgates/${encodeURIComponent(docx)}`,
  }
})

export const TAILGATE_TOC_FILE = {
  title: 'DRS Tailgate Library — Table of Contents',
  fileName: 'DRS_Library_Table_of_Contents_v4_3.pdf',
  docxFileName: 'DRS_Library_Table_of_Contents_v4_3.docx',
  href: `/library/tailgates/${encodeURIComponent('DRS_Library_Table_of_Contents_v4_3.pdf')}`,
  docxHref: `/library/tailgates/${encodeURIComponent('DRS_Library_Table_of_Contents_v4_3.docx')}`,
}

export const DAILY_TAILGATE_FORM = {
  title: 'Daily Tailgate Meeting Form',
  fileName: 'DRS_Daily_Tailgate_Meeting_50_v1_1.pdf',
  docxFileName: 'DRS_Daily_Tailgate_Meeting_50_v1_1.docx',
  href: `/library/tailgates/${encodeURIComponent('DRS_Daily_Tailgate_Meeting_50_v1_1.pdf')}`,
  docxHref: `/library/tailgates/${encodeURIComponent('DRS_Daily_Tailgate_Meeting_50_v1_1.docx')}`,
}

/** Part 2 of TOC — external accredited resources (clickable web links) */
export const RESOURCE_DIRECTORY: ResourceLink[] = [
  {
    id: 'res-ccohs',
    name: 'CCOHS — Canadian Centre for Occupational Health and Safety',
    region: 'Canada — Federal',
    bestFor: 'Federal guidance on safety talks, topic library, and Safe Work app.',
    href: 'https://www.ccohs.ca/',
    note: 'Government of Canada Crown corporation.',
  },
  {
    id: 'res-bccsa',
    name: 'BCCSA — BC Construction Safety Alliance Toolbox Talks',
    region: 'Canada — BC',
    bestFor: 'JHAs, ladder safety, cold/heat stress. COR-aligned.',
    href: 'https://www.bccsa.ca/',
  },
  {
    id: 'res-ihsa',
    name: 'IHSA — Infrastructure Health & Safety Association Safety Talks',
    region: 'Canada — Ontario',
    bestFor: 'Utility work, grounding, rigging, trenching and soil mechanics.',
    href: 'https://www.ihsa.ca/',
    note: 'Provincially designated HSA under Ontario WSIB framework.',
  },
  {
    id: 'res-wsbc',
    name: 'WorkSafeBC — Hazard & Exposure Guidance',
    region: 'Canada — BC',
    bestFor: 'BC OHS Regulation, hazard bulletins, investigation reports.',
    href: 'https://www.worksafebc.com/',
  },
  {
    id: 'res-osha',
    name: 'OSHA — Construction Industry Safety & Health Topics',
    region: 'United States — Federal',
    bestFor: 'US federal construction hazard standards by topic.',
    href: 'https://www.osha.gov/construction',
  },
  {
    id: 'res-phmsa',
    name: 'PHMSA — Pipeline and Hazardous Materials Safety Administration',
    region: 'United States — Federal',
    bestFor: 'Pipeline safety, damage prevention, contractor awareness (API RP 1173).',
    href: 'https://www.phmsa.dot.gov/',
  },
  {
    id: 'res-niosh',
    name: 'NIOSH / CDC — Construction Toolbox Talks',
    region: 'United States — Federal',
    bestFor: 'Research-backed construction toolbox talks (with CPWR).',
    href: 'https://www.cdc.gov/niosh/construction/',
  },
  {
    id: 'res-swa',
    name: 'Safe Work Australia — Safety Topic Library',
    region: 'Australia — Federal',
    bestFor: 'Federal WHS guidance and topic library.',
    href: 'https://www.safeworkaustralia.gov.au/',
  },
]

export function getTopicById(id: string): TailgateTopic | undefined {
  return TAILGATE_TOPICS.find((t) => t.id === id || t.code === id)
}

export function topicsBySection(): { section: string; number: number; topics: TailgateTopic[] }[] {
  return TAILGATE_SECTIONS.map((s) => ({
    section: s.title,
    number: s.number,
    topics: TAILGATE_TOPICS.filter((t) => t.sectionNumber === s.number),
  }))
}
