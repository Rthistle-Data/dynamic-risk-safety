import type { InspectionCategory } from '@/types'

/** Focus inspection checklist items by discipline — Yes / No / N/A / Deficiency */
export interface ChecklistItemDef {
  id: string
  text: string
  critical?: boolean
}

export type ChecklistResponse = 'yes' | 'no' | 'na' | 'deficiency' | ''

export const FOCUS_INSPECTION_TEMPLATES: Record<
  InspectionCategory,
  { title: string; items: ChecklistItemDef[] }
> = {
  'Excavation / Shoring': {
    title: 'Excavation Safety Focus Inspection',
    items: [
      { id: 'exc-1', text: 'Competent person identified and present on site', critical: true },
      { id: 'exc-2', text: 'Utility locates current and visible at work face', critical: true },
      { id: 'exc-3', text: 'Spoil setback ≥ 0.6 m (2 ft) from edge' },
      { id: 'exc-4', text: 'Protective system (slope/bench/shoring/box) matches soil type', critical: true },
      { id: 'exc-5', text: 'Safe access/egress within 7.5 m (25 ft) of workers' },
      { id: 'exc-6', text: 'Water accumulation controlled / dewatering in place' },
      { id: 'exc-7', text: 'Atmospheric testing completed where required', critical: true },
      { id: 'exc-8', text: 'Barricades / edge protection for open excavations' },
      { id: 'exc-9', text: 'Mobile equipment kept clear of spoil and edge' },
      { id: 'exc-10', text: 'Daily excavation inspection documented' },
    ],
  },
  'LOTO Verification': {
    title: 'LOTO / Energy Isolation Focus Inspection',
    items: [
      { id: 'loto-1', text: 'Isolation plan reviewed with affected workers', critical: true },
      { id: 'loto-2', text: 'All energy sources identified (electrical, mechanical, pressure, etc.)', critical: true },
      { id: 'loto-3', text: 'Locks and tags applied at isolation points' },
      { id: 'loto-4', text: 'Zero-energy verification completed and recorded', critical: true },
      { id: 'loto-5', text: 'Group lockbox / hasp used for multi-worker isolation' },
      { id: 'loto-6', text: 'Try-start / residual energy release attempted safely' },
      { id: 'loto-7', text: 'Handover photos or isolation board updated' },
      { id: 'loto-8', text: 'Only authorized workers remove locks' },
    ],
  },
  'Fall Protection': {
    title: 'Fall Protection Focus Inspection',
    items: [
      { id: 'fp-1', text: 'Fall hazards ≥ 3 m (or jurisdiction threshold) controlled', critical: true },
      { id: 'fp-2', text: 'Anchorage rated and inspected', critical: true },
      { id: 'fp-3', text: 'Harness fit, inspection tags current' },
      { id: 'fp-4', text: 'SRL / lanyard compatible with free-fall distance' },
      { id: 'fp-5', text: 'Rescue plan documented and equipment available', critical: true },
      { id: 'fp-6', text: 'Leading edges / openings guarded or covered' },
      { id: 'fp-7', text: '100% tie-off maintained during transition' },
    ],
  },
  'Confined Space Entry': {
    title: 'Confined Space Entry Focus Inspection',
    items: [
      { id: 'cse-1', text: 'Space classified and permit completed', critical: true },
      { id: 'cse-2', text: 'Atmospheric testing before and during entry', critical: true },
      { id: 'cse-3', text: 'Attendant present and communication method working', critical: true },
      { id: 'cse-4', text: 'Rescue plan and retrieval equipment staged', critical: true },
      { id: 'cse-5', text: 'Energy isolation complete (LOTO)' },
      { id: 'cse-6', text: 'Entrant training and medical fitness verified' },
      { id: 'cse-7', text: 'Ventilation adequate for task and contaminants' },
    ],
  },
  'Critical Path Verification': {
    title: 'Critical Path Verification',
    items: [
      { id: 'cp-1', text: 'Critical steps identified on JSA / permit', critical: true },
      { id: 'cp-2', text: 'Hold points assigned to named roles' },
      { id: 'cp-3', text: 'Stop-work authority briefed to crew' },
      { id: 'cp-4', text: 'Independent verification of life-critical barriers', critical: true },
      { id: 'cp-5', text: 'Schedule pressure discussed; no shortcuts accepted' },
      { id: 'cp-6', text: 'Change-management trigger defined for re-brief' },
    ],
  },
  'Hot Work / Welding': {
    title: 'Hot Work / Welding Focus Inspection',
    items: [
      { id: 'hw-1', text: 'Hot work permit current and posted', critical: true },
      { id: 'hw-2', text: 'Fire watch assigned with extinguisher ready', critical: true },
      { id: 'hw-3', text: 'Combustibles removed or shielded within 11 m (35 ft)' },
      { id: 'hw-4', text: 'Gas monitoring where atmospheres may be hazardous' },
      { id: 'hw-5', text: 'Cylinders secured, upright, with flashback arrestors' },
      { id: 'hw-6', text: 'PPE: welding hood, FR clothing, gloves appropriate' },
      { id: 'hw-7', text: 'Post-work fire watch duration completed' },
    ],
  },
  'Mobile Equipment': {
    title: 'Mobile Equipment Focus Inspection',
    items: [
      { id: 'me-1', text: 'Pre-use walkaround completed and defects logged', critical: true },
      { id: 'me-2', text: 'Operator certified / competent for machine type', critical: true },
      { id: 'me-3', text: 'Spotter used where visibility limited' },
      { id: 'me-4', text: 'Exclusion / kill-radius zones enforced around swing radius', critical: true },
      { id: 'me-5', text: 'Seat belt in use; ROPS/FOPS intact' },
      { id: 'me-6', text: 'Travel lanes and pedestrian separation clear' },
      { id: 'me-7', text: 'Backup alarms / cameras functional' },
    ],
  },
  'Scaffold Safety': {
    title: 'Scaffold Safety Focus Inspection',
    items: [
      { id: 'sc-1', text: 'Scaffold tagged and inspected by competent person', critical: true },
      { id: 'sc-2', text: 'Base plates / mudsills stable and level' },
      { id: 'sc-3', text: 'Guardrails, midrails, and toeboards complete' },
      { id: 'sc-4', text: 'Access ladder / stair tower secured' },
      { id: 'sc-5', text: 'Platform fully planked; no gaps' },
      { id: 'sc-6', text: 'Tied / braced per manufacturer and regulation', critical: true },
      { id: 'sc-7', text: 'Max load not exceeded; materials stacked safely' },
    ],
  },
  'Site Conditions': {
    title: 'Site Conditions Focus Inspection',
    items: [
      { id: 'site-1', text: 'Housekeeping: walkways free of trip hazards' },
      { id: 'site-2', text: 'Lighting adequate for task and egress' },
      { id: 'site-3', text: 'Signage and barricades match active hazards' },
      { id: 'site-4', text: 'Emergency muster and first aid locations known' },
      { id: 'site-5', text: 'Weather / environmental controls in place' },
      { id: 'site-6', text: 'Spill kits and waste segregation available' },
      { id: 'site-7', text: 'Temporary power and cords managed safely' },
    ],
  },
  'Traffic Management': {
    title: 'Traffic Management Focus Inspection',
    items: [
      { id: 'tm-1', text: 'Traffic control plan available and briefed', critical: true },
      { id: 'tm-2', text: 'Signage, cones, and barriers placed per plan' },
      { id: 'tm-3', text: 'Flag persons trained and equipped (hi-vis, radios)' },
      { id: 'tm-4', text: 'Worker separation from live traffic maintained' },
      { id: 'tm-5', text: 'Delivery / haul routes controlled' },
      { id: 'tm-6', text: 'Night work lighting and retro-reflectivity adequate' },
    ],
  },
  'Hazardous Materials': {
    title: 'Hazardous Materials / WHMIS Focus Inspection',
    items: [
      { id: 'hm-1', text: 'SDS available for products in use', critical: true },
      { id: 'hm-2', text: 'Containers labeled (WHMIS / GHS)' },
      { id: 'hm-3', text: 'Compatible storage; flammables cabinet where required' },
      { id: 'hm-4', text: 'PPE matches SDS requirements' },
      { id: 'hm-5', text: 'Spill response materials staged' },
      { id: 'hm-6', text: 'Worker WHMIS training current' },
    ],
  },
  Other: {
    title: 'General HSE Focus Inspection',
    items: [
      { id: 'oth-1', text: 'Task-specific hazards identified on FLHA' },
      { id: 'oth-2', text: 'Controls implemented and effective' },
      { id: 'oth-3', text: 'PPE compliance for the task' },
      { id: 'oth-4', text: 'Emergency procedures known to crew' },
      { id: 'oth-5', text: 'Deficiencies documented with corrective actions' },
    ],
  },
}

export function checklistForCategory(category: InspectionCategory) {
  return FOCUS_INSPECTION_TEMPLATES[category] || FOCUS_INSPECTION_TEMPLATES.Other
}
